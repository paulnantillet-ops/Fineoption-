"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { EXEMPLE_INITIAL, EXEMPLES, IDEES } from "@/content/exemple";
import { fr } from "@/lib/format";
import { readNdjson } from "@/lib/ndjson";
import type { FineResult, SearchEvent, SearchRequest, Usage } from "@/lib/schema";
import { AccountMenu } from "./AccountMenu";
import { useAuth } from "./AuthProvider";
import { Logo } from "./icons";
import { ResultView, type ResultMode } from "./ResultView";

type View = { mode: ResultMode; result: FineResult | null; request: SearchRequest; queries: string[]; legende?: string };

const exempleView = (cle: keyof typeof EXEMPLES): View => ({
  mode: "example",
  result: EXEMPLES[cle].resultat,
  request: EXEMPLES[cle].demande,
  queries: [],
  legende: EXEMPLES[cle].legende,
});

const formOf = (demande: SearchRequest) => ({
  besoin: demande.besoin,
  budget: String(demande.budget),
  ville: demande.ville,
  dates: demande.dates,
});
type Notice = { text: string; tone: "error" | "info"; action?: "login" | "plans" };

class SearchFailure extends Error {
  constructor(
    public code: string,
    public usage?: Usage,
  ) {
    super(code);
  }
}

const MESSAGES: Record<string, Notice> = {
  auth: { text: "Ta session a expiré. Reconnecte-toi pour lancer ta recherche.", tone: "error", action: "login" },
  quota: { text: "Tu as utilisé toutes tes recherches du mois.", tone: "error", action: "plans" },
  invalid: { text: "Vérifie ton projet et ton budget.", tone: "error" },
  config: { text: "La recherche en direct n’est pas encore ouverte. Réessaie bientôt.", tone: "info" },
  busy: { text: "Beaucoup de monde en ce moment. Réessaie dans une minute.", tone: "error" },
  refused: { text: "Je ne peux pas traiter cette demande. Reformule-la.", tone: "error" },
  no_result: { text: "Je n’ai pas trouvé d’options fiables. Précise ta demande et réessaie.", tone: "error" },
  cancelled: { text: "Recherche arrêtée.", tone: "info" },
  network: { text: "Connexion perdue. Vérifie ton réseau et réessaie.", tone: "error" },
  upstream: { text: "Ça n’a pas marché. Réessaie dans un instant.", tone: "error" },
};

export function SearchApp({ children }: { children: ReactNode }) {
  const { configured, session, usage, setUsage, refreshUsage, openLogin, authFetch } = useAuth();
  const [form, setForm] = useState(() => formOf(EXEMPLES[EXEMPLE_INITIAL].demande));
  const [idea, setIdea] = useState<number | null>(() => IDEES.findIndex((i) => i.exemple === EXEMPLE_INITIAL));
  const [view, setView] = useState<View>(() => exempleView(EXEMPLE_INITIAL));
  const [notice, setNotice] = useState<Notice | null>(null);
  const [toast, setToast] = useState("");
  const controller = useRef<AbortController | null>(null);
  const refresh = useRef(refreshUsage);
  const loading = view.mode === "loading";

  useEffect(() => {
    refresh.current = refreshUsage;
  }, [refreshUsage]);

  // Retour de la page de paiement Stripe.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("abonnement") !== "ok") return;
    setToast("Merci ! Ton abonnement Fineoption+ est activé.");
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    const timers = [2500, 6000].map((delay) => window.setTimeout(() => void refresh.current(), delay));
    timers.push(window.setTimeout(() => setToast(""), 7000));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loading) {
      controller.current?.abort();
      return;
    }
    const besoin = form.besoin.trim();
    const budget = Math.round(Number(form.budget));
    const ville = form.ville.trim();
    const dates = form.dates.trim();
    if (besoin.length < 3) return setNotice({ text: "Écris ce que tu veux faire.", tone: "error" });
    if (!(budget > 0)) return setNotice({ text: "Indique ton budget en euros.", tone: "error" });
    if (!configured) return setNotice(MESSAGES.config);
    if (!session) {
      openLogin("Crée ton compte gratuit pour lancer ta recherche : des recherches sont offertes chaque mois.");
      return;
    }
    if (usage && usage.remaining <= 0) return setNotice(MESSAGES.quota);

    const request = { besoin, budget, ville, dates };
    const previous = view;
    const abort = new AbortController();
    controller.current = abort;
    setNotice(null);
    setView({ mode: "loading", result: null, request, queries: [] });
    if (window.innerWidth < 960) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById("resultat")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }

    try {
      const response = await authFetch("/api/search", {
        method: "POST",
        body: JSON.stringify(request),
        signal: abort.signal,
      });
      if (!response.ok || !response.body) {
        const data = (await response.json().catch(() => ({}))) as { error?: string; usage?: Usage };
        throw new SearchFailure(data.error ?? "upstream", data.usage);
      }
      let done = false;
      await readNdjson<SearchEvent>(response.body, (evt) => {
        if (evt.type === "search") {
          setView((v) => (v.mode === "loading" ? { ...v, queries: [...v.queries, evt.query].slice(-5) } : v));
        } else if (evt.type === "result") {
          done = true;
          setView({ mode: "done", result: evt.result, request, queries: [] });
          setUsage(evt.usage);
        } else if (evt.type === "error") {
          throw new SearchFailure(evt.code);
        }
      });
      if (!done) throw new SearchFailure("upstream");
    } catch (error) {
      const code =
        error instanceof SearchFailure ? error.code : abort.signal.aborted ? "cancelled" : "network";
      if (error instanceof SearchFailure && error.usage) setUsage(error.usage);
      setView(previous);
      setNotice(MESSAGES[code] ?? MESSAGES.upstream);
    } finally {
      controller.current = null;
    }
  }

  function chooseIdea(index: number) {
    const { demande, exemple } = IDEES[index];
    setForm(formOf(demande));
    setIdea(index);
    setNotice(null);
    // Tant qu'aucune vraie recherche n'a été faite, l'idée montre aussi son exemple de réponse.
    if (exemple && view.mode === "example") setView(exempleView(exemple));
  }

  return (
    <>
      <div className="hero band">
        <div className="wrap">
          <header className="topbar">
            <a className="logo" href="#outil" aria-label="Fineoption">
              <Logo />
              Fineoption
            </a>
            <nav className="nav" aria-label="Sections">
              <a href="#comment">Comment ça marche</a>
              <a href="#bons-plans">Bons plans</a>
              <a href="#tarifs">Tarifs</a>
              <a href="#questions">Questions</a>
            </nav>
            <AccountMenu />
          </header>

          <section id="outil" aria-label="Recherche">
            <div className="head">
              <h1>Dépense moins, à chaque décision.</h1>
              <p className="lede">
                Dis ce que tu veux faire, ton budget et ta ville. Fineoption cherche les prix du jour, te montre où aller
                et ce qu’il te restera.
              </p>
            </div>
            <form className="composer" onSubmit={submit} noValidate>
              <div className="fields">
                <div className="field f-projet">
                  <label htmlFor="besoin">Ton projet</label>
                  <input
                    id="besoin"
                    type="text"
                    maxLength={300}
                    autoComplete="off"
                    placeholder="Ex. : un cadeau de Noël pour ma mère"
                    value={form.besoin}
                    onChange={(event) => {
                      setForm({ ...form, besoin: event.target.value });
                      setIdea(null);
                    }}
                  />
                </div>
                <div className="field f-budget">
                  <label htmlFor="budget">Budget</label>
                  <div className="money">
                    <input
                      id="budget"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      placeholder="400"
                      value={form.budget}
                      onChange={(event) => setForm({ ...form, budget: event.target.value })}
                    />
                    <span aria-hidden="true">€</span>
                  </div>
                </div>
                <div className="field f-ville">
                  <label htmlFor="ville">Ta ville</label>
                  <input
                    id="ville"
                    type="text"
                    maxLength={80}
                    autoComplete="address-level2"
                    placeholder="Nantes"
                    value={form.ville}
                    onChange={(event) => setForm({ ...form, ville: event.target.value })}
                  />
                </div>
                <div className="field f-dates">
                  <label htmlFor="dates">{fr("Quand ?")}</label>
                  <input
                    id="dates"
                    type="text"
                    maxLength={80}
                    autoComplete="off"
                    placeholder="Ex. : 10 au 12 mars"
                    value={form.dates}
                    onChange={(event) => setForm({ ...form, dates: event.target.value })}
                  />
                </div>
              </div>
              <button className={`go${loading ? " busy" : ""}`} type="submit">
                {loading ? "Arrêter la recherche" : "Trouver la meilleure option"}
              </button>
            </form>
            <div className="ideas" role="group" aria-label="Idées de recherche">
              <span>{fr("Idées :")}</span>
              {IDEES.map((item, index) => (
                <button
                  key={item.label}
                  type="button"
                  className="chip"
                  aria-pressed={idea === index}
                  onClick={() => chooseIdea(index)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="hero-foot" role="status" aria-live="polite">
              {notice ? (
                <p className={`msg${notice.tone === "info" ? " info" : ""}`}>
                  {fr(notice.text)}
                  {notice.action === "login" && (
                    <button type="button" className="msg-act" onClick={() => openLogin()}>
                      Se connecter
                    </button>
                  )}
                  {notice.action === "plans" && (
                    <a className="msg-act" href="#tarifs">
                      Voir Fineoption+
                    </a>
                  )}
                </p>
              ) : session && usage ? (
                <p className="msg info">
                  {usage.remaining} recherche{usage.remaining > 1 ? "s" : ""} restante{usage.remaining > 1 ? "s" : ""} ce
                  mois-ci.
                </p>
              ) : null}
            </div>
          </section>
        </div>
      </div>

      <main>
        <ResultView
          mode={view.mode}
          result={view.result}
          request={view.request}
          queries={view.queries}
          legende={view.legende}
        />
        {children}
      </main>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
