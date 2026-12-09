"use client";

import { useState } from "react";
import { FREE_LIMIT, PLUS_LIMIT } from "@/lib/limits";
import { useAuth } from "./AuthProvider";

const SOON = "Les abonnements ouvrent très bientôt. En attendant, l’accès Découverte est gratuit.";

export function Pricing() {
  const { configured, session, usage, openLogin, authFetch, openPortal } = useAuth();
  const [cgv, setCgv] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const plus = usage?.plan === "plus";

  async function subscribe() {
    setMessage("");
    if (!configured) return setMessage(SOON);
    if (!session) return openLogin("Connecte-toi pour t’abonner à Fineoption+.");
    if (!cgv) return setMessage("Coche la case pour accepter les conditions générales.");
    setBusy(true);
    try {
      const response = await authFetch("/api/checkout", { method: "POST", body: JSON.stringify({ cgv: true }) });
      const data = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
      if (response.ok && data.url) {
        window.location.assign(data.url);
        return;
      }
      setMessage(
        data.error === "config"
          ? SOON
          : data.error === "already"
            ? "Ton abonnement Fineoption+ est déjà actif."
            : "Le paiement n’a pas pu s’ouvrir. Réessaie dans un instant.",
      );
    } catch {
      setMessage("Connexion perdue. Réessaie dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  async function manage() {
    setBusy(true);
    setMessage((await openPortal()) ?? "");
    setBusy(false);
  }

  return (
    <section className="band sec" id="tarifs">
      <div className="wrap">
        <h2>Un abonnement pour toutes tes dépenses</h2>
        <p className="intro">Commence gratuitement. Passe à Fineoption+ quand tu veux, et arrête quand tu veux.</p>
        <div className="plans">
          <div className="plan">
            <h3>Découverte</h3>
            <p className="amount">0 €</p>
            <ul>
              <li>
                {FREE_LIMIT} recherche{FREE_LIMIT > 1 ? "s" : ""} par mois
              </li>
              <li>Les prix du jour, avec leurs sources</li>
              <li>Le lieu sur la carte et les astuces</li>
            </ul>
            <a className="btn outline" href="#outil">
              Essayer gratuitement
            </a>
          </div>
          <div className="plan pro">
            <h3>Fineoption+</h3>
            <p className="amount">
              4,99 € <small>par mois</small>
            </p>
            <ul>
              <li>Jusqu’à {PLUS_LIMIT} recherches par mois</li>
              <li>Courses, voyages, sorties, achats&nbsp;: tout est compris</li>
              <li>Sans engagement, résiliable en ligne à tout moment</li>
            </ul>
            {plus ? (
              <button className="btn lime" type="button" onClick={() => void manage()} disabled={busy}>
                Gérer mon abonnement
              </button>
            ) : (
              <>
                <label className="consent">
                  <input type="checkbox" checked={cgv} onChange={(event) => setCgv(event.target.checked)} />
                  <span>
                    J’accepte les <a href="/cgv">conditions générales</a> et je demande à profiter du service tout de
                    suite. Si je me rétracte dans les 14&nbsp;jours, je paie seulement la part déjà utilisée.
                  </span>
                </label>
                <button className="btn lime" type="button" onClick={() => void subscribe()} disabled={busy}>
                  {busy ? "Ouverture du paiement…" : "S’abonner"}
                </button>
              </>
            )}
            {message && <p className="msg">{message}</p>}
          </div>
        </div>
        <p className="note plans-note">TVA non applicable, article 293&nbsp;B du CGI. Paiement sécurisé par Stripe.</p>
      </div>
    </section>
  );
}
