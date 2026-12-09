"use client";

import { useEffect, useRef, useState } from "react";
import { CloseIcon } from "./icons";

type AuthFetch = (path: string, init?: RequestInit) => Promise<Response>;

// Formulaire de carte SumUp (saisie de la carte, accord pour les débits mensuels, 3-D Secure).
const WIDGET_SRC = "https://gateway.sumup.com/gateway/ecom/card/v2/sdk.js";

declare global {
  interface Window {
    SumUpCard?: {
      mount: (options: {
        id: string;
        checkoutId: string;
        locale?: string;
        onResponse: (type: string, body: unknown) => void;
      }) => { unmount?: () => void };
    };
  }
}

function loadWidget(): Promise<void> {
  if (window.SumUpCard) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("widget"));
    document.head.appendChild(script);
  });
}

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="billing-title">
        <button className="close" type="button" onClick={onClose} aria-label="Fermer">
          <CloseIcon />
        </button>
        <h2 id="billing-title">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/** Paiement de l'abonnement : la carte est saisie dans le formulaire sécurisé de SumUp. */
export function PaymentDialog({
  checkoutId,
  authFetch,
  onClose,
  onPaid,
}: {
  checkoutId: string;
  authFetch: AuthFetch;
  onClose: () => void;
  onPaid: () => void;
}) {
  const [state, setState] = useState<"loading" | "ready" | "checking" | "failed">("loading");
  const [message, setMessage] = useState("");
  const mounted = useRef(false);

  useEffect(() => {
    if (mounted.current) return;
    mounted.current = true;

    async function confirm() {
      setState("checking");
      for (let attempt = 0; attempt < 10; attempt++) {
        try {
          const response = await authFetch("/api/checkout/confirm", { method: "POST", body: JSON.stringify({ checkoutId }) });
          const { status } = (await response.json().catch(() => ({}))) as { status?: string };
          if (status === "PAID") return onPaid();
          if (status === "FAILED" || status === "EXPIRED") break;
        } catch {
          // Réseau coupé : on réessaie.
        }
        await new Promise((resolve) => window.setTimeout(resolve, 2000));
      }
      setState("failed");
      setMessage("Le paiement n’a pas abouti et l’abonnement n’est pas activé. Réessaie, ou utilise une autre carte.");
    }

    loadWidget()
      .then(() => {
        window.SumUpCard!.mount({
          id: "sumup-card",
          checkoutId,
          locale: "fr-FR",
          onResponse: (type) => {
            if (type === "success" || type === "error" || type === "fail") void confirm();
          },
        });
        setState("ready");
      })
      .catch(() => {
        setState("failed");
        setMessage("Le formulaire de paiement n’a pas pu se charger. Vérifie ta connexion et réessaie.");
      });
  }, [checkoutId, authFetch, onPaid]);

  return (
    <Dialog title="Paiement Fineoption+" onClose={onClose}>
      <p>
        <b>4,99 € par mois</b>, payés aujourd’hui puis chaque mois à la même date. Résiliable à tout moment.
      </p>
      {state === "loading" && <p className="note">Chargement du paiement sécurisé…</p>}
      <div id="sumup-card" hidden={state !== "ready"} />
      {state === "checking" && <p className="note">Vérification du paiement…</p>}
      {message && (
        <p className="form-error" role="alert">
          {message}
        </p>
      )}
      <p className="note">
        Paiement sécurisé par SumUp. En validant, tu autorises Fineoption à débiter cette carte de 4,99 € chaque mois
        jusqu’à ta résiliation. Fineoption n’a jamais accès à ton numéro de carte.
      </p>
    </Dialog>
  );
}

type Subscription = {
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  cardLast4: string | null;
  nextRetryAt: string | null;
  payments: { created_at: string; amount: number; status: string }[];
};

const date = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const euros = (n: number) => Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const PAY_STATUS: Record<string, string> = { PAID: "payé", FAILED: "refusé", EXPIRED: "expiré" };

/** « Gérer mon abonnement » : statut, prochaine date, carte, résiliation, derniers paiements. */
export function ManageDialog({
  authFetch,
  onClose,
  onChanged,
  onPayAgain,
}: {
  authFetch: AuthFetch;
  onClose: () => void;
  onChanged: () => void;
  onPayAgain: () => void;
}) {
  const [sub, setSub] = useState<Subscription | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    authFetch("/api/subscription")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        setSub(((await response.json()) as { subscription: Subscription }).subscription);
      })
      .catch(() => setError("Impossible d’afficher ton abonnement pour le moment."));
  }, [authFetch]);

  async function act(action: "cancel" | "resume") {
    setBusy(true);
    setError("");
    try {
      const response = await authFetch("/api/subscription", { method: "POST", body: JSON.stringify({ action }) });
      if (!response.ok) throw new Error();
      setSub(((await response.json()) as { subscription: Subscription }).subscription);
      onChanged();
    } catch {
      setError("La modification n’a pas pu être enregistrée. Réessaie dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  const active = sub?.status === "active" || sub?.status === "past_due";
  return (
    <Dialog title="Mon abonnement" onClose={onClose}>
      {!sub && !error && <p className="note">Chargement…</p>}
      {sub && !active && <p>Tu n’as pas d’abonnement Fineoption+ en cours.</p>}
      {sub && active && (
        <>
          {sub.status === "past_due" && (
            <p className="form-error" role="alert">
              Le dernier paiement a été refusé.
              {sub.nextRetryAt ? ` Nouvel essai le ${date(sub.nextRetryAt)}.` : ""} Tu gardes l’accès en attendant.
            </p>
          )}
          <p>
            <b>Fineoption+</b> · 4,99 € par mois
            {sub.currentPeriodEnd && (
              <>
                <br />
                {sub.cancelAtPeriodEnd
                  ? `Résilié : accès jusqu’au ${date(sub.currentPeriodEnd)}.`
                  : `Prochain paiement le ${date(sub.currentPeriodEnd)}.`}
              </>
            )}
            {sub.cardLast4 && (
              <>
                <br />
                Carte •••• {sub.cardLast4}
              </>
            )}
          </p>
          {sub.status === "past_due" && (
            <button className="btn green" type="button" onClick={onPayAgain}>
              Payer avec une autre carte
            </button>
          )}
          <button className="btn outline" type="button" disabled={busy} onClick={() => void act(sub.cancelAtPeriodEnd ? "resume" : "cancel")}>
            {sub.cancelAtPeriodEnd ? "Reprendre mon abonnement" : "Résilier"}
          </button>
          {!sub.cancelAtPeriodEnd && <p className="note">Si tu résilies, tu gardes Fineoption+ jusqu’à la fin du mois déjà payé.</p>}
        </>
      )}
      {sub && sub.payments.length > 0 && (
        <div>
          <p className="note">Derniers paiements</p>
          {sub.payments.map((p) => (
            <p key={p.created_at} className="note">
              {date(p.created_at)} · {euros(p.amount)} · {PAY_STATUS[p.status] ?? p.status}
            </p>
          ))}
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
