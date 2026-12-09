"use client";

import type { Session } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import type { Usage } from "@/lib/schema";
import { authConfigured, getSupabase } from "@/lib/supabase-browser";
import { ManageDialog, PaymentDialog } from "./Billing";
import { CloseIcon } from "./icons";

type AuthContextValue = {
  /** Faux tant que les clés Supabase ne sont pas renseignées : le site reste alors une vitrine. */
  configured: boolean;
  ready: boolean;
  session: Session | null;
  usage: Usage | null;
  setUsage: (usage: Usage) => void;
  refreshUsage: () => Promise<void>;
  openLogin: (reason?: string) => void;
  signOut: () => Promise<void>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
  /** Ouvre la fenêtre « Mon abonnement ». Renvoie un message d'erreur, ou null. */
  openPortal: () => Promise<string | null>;
  /** Prépare le paiement SumUp et ouvre le formulaire de carte. Renvoie un code d'erreur, ou null. */
  startSubscription: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!authConfigured);
  const [usage, setUsage] = useState<Usage | null>(null);
  const [login, setLogin] = useState<{ open: boolean; reason?: string }>({ open: false });
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [manageOpen, setManageOpen] = useState(false);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setReady(true);
      if (next) setLogin({ open: false });
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const token = session?.access_token ?? null;

  const authFetch = useCallback(
    (path: string, init: RequestInit = {}) => {
      const headers = new Headers(init.headers);
      headers.set("Content-Type", "application/json");
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return fetch(path, { ...init, headers });
    },
    [token],
  );

  const refreshUsage = useCallback(async () => {
    if (!token) {
      setUsage(null);
      return;
    }
    try {
      const response = await authFetch("/api/me");
      if (response.ok) setUsage(((await response.json()) as { usage: Usage }).usage);
    } catch {
      // Réseau coupé : on garde le dernier quota connu.
    }
  }, [token, authFetch]);

  useEffect(() => {
    void refreshUsage();
  }, [refreshUsage]);

  const signOut = useCallback(async () => {
    await getSupabase()?.auth.signOut();
    setUsage(null);
  }, []);

  const openLogin = useCallback((reason?: string) => setLogin({ open: true, reason }), []);
  const closeLogin = useCallback(() => setLogin({ open: false }), []);

  const openPortal = useCallback(async () => {
    setManageOpen(true);
    return null;
  }, []);

  const startSubscription = useCallback(async () => {
    try {
      const response = await authFetch("/api/checkout", { method: "POST", body: JSON.stringify({ cgv: true }) });
      const data = (await response.json().catch(() => ({}))) as { checkoutId?: string; error?: string };
      if (response.ok && data.checkoutId) {
        setManageOpen(false);
        setCheckoutId(data.checkoutId);
        return null;
      }
      return data.error ?? "server";
    } catch {
      return "network";
    }
  }, [authFetch]);

  const closePayment = useCallback(() => setCheckoutId(null), []);
  const paid = useCallback(() => {
    setCheckoutId(null);
    window.location.assign("/?abonnement=ok");
  }, []);
  const closeManage = useCallback(() => setManageOpen(false), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: authConfigured,
      ready,
      session,
      usage,
      setUsage,
      refreshUsage,
      openLogin,
      signOut,
      authFetch,
      openPortal,
      startSubscription,
    }),
    [ready, session, usage, refreshUsage, openLogin, signOut, authFetch, openPortal, startSubscription],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      {login.open && <LoginDialog reason={login.reason} onClose={closeLogin} />}
      {checkoutId && <PaymentDialog checkoutId={checkoutId} authFetch={authFetch} onClose={closePayment} onPaid={paid} />}
      {manageOpen && (
        <ManageDialog
          authFetch={authFetch}
          onClose={closeManage}
          onChanged={() => void refreshUsage()}
          onPayAgain={() => void startSubscription()}
        />
      )}
    </AuthContext.Provider>
  );
}

function LoginDialog({ reason, onClose }: { reason?: string; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    input.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const supabase = getSupabase();
    const address = email.trim();
    if (!supabase) return;
    if (!/^\S+@\S+\.\S+$/.test(address)) {
      setState("error");
      setError("Vérifie ton adresse e-mail.");
      return;
    }
    setState("sending");
    const { error: sendError } = await supabase.auth.signInWithOtp({
      email: address,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    if (sendError) {
      setState("error");
      setError(
        sendError.status === 429
          ? "Trop de demandes d’un coup. Attends une minute et réessaie."
          : "L’envoi n’a pas marché. Réessaie dans un instant.",
      );
      return;
    }
    setState("sent");
  }

  return (
    <div
      className="overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="login-title">
        <button className="close" type="button" onClick={onClose} aria-label="Fermer">
          <CloseIcon />
        </button>
        {state === "sent" ? (
          <>
            <h2 id="login-title">Regarde tes e-mails</h2>
            <p>
              On t’a envoyé un lien de connexion à <b>{email.trim()}</b>. Ouvre-le sur cet appareil&nbsp;: tu
              reviendras ici, connecté.
            </p>
            <p className="note">Rien reçu&nbsp;? Regarde dans tes spams, ou réessaie dans une minute.</p>
            <button className="btn green" type="button" onClick={onClose}>
              OK
            </button>
          </>
        ) : (
          <form onSubmit={submit} noValidate>
            <h2 id="login-title">Connexion</h2>
            <p>{reason ?? "Entre ton e-mail : on t’envoie un lien pour te connecter, sans mot de passe."}</p>
            <label htmlFor="login-email">Ton e-mail</label>
            <input
              ref={input}
              id="login-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="prenom@exemple.fr"
            />
            {state === "error" && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="btn green" type="submit" disabled={state === "sending"}>
              {state === "sending" ? "Envoi…" : "Recevoir mon lien de connexion"}
            </button>
            <p className="note">
              En créant ton compte, tu acceptes les <a href="/cgv">conditions générales</a> et la{" "}
              <a href="/confidentialite">politique de confidentialité</a>.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
