"use client";

import { useState } from "react";
import { useAuth } from "./AuthProvider";

export function AccountMenu() {
  const { configured, ready, session, usage, openLogin, signOut, openPortal } = useAuth();
  const [error, setError] = useState("");

  if (!configured || !ready) {
    return (
      <a className="btn lime" href="#tarifs">
        S’abonner
      </a>
    );
  }

  if (!session) {
    return (
      <div className="acct">
        <button type="button" className="acct-link" onClick={() => openLogin()}>
          Se connecter
        </button>
        <a className="btn lime" href="#tarifs">
          S’abonner
        </a>
      </div>
    );
  }

  const email = session.user.email ?? "";
  const plus = usage?.plan === "plus";
  return (
    <details className="acct-menu">
      <summary>
        <span className="avatar" aria-hidden="true">
          {(email[0] ?? "?").toUpperCase()}
        </span>
        <span className="acct-label">Mon compte</span>
      </summary>
      <div className="acct-pop">
        <p className="acct-mail">{email}</p>
        <p>
          <b>{plus ? "Fineoption+" : "Formule Découverte"}</b>
          {usage && (
            <small>
              {usage.remaining} recherche{usage.remaining > 1 ? "s" : ""} restante{usage.remaining > 1 ? "s" : ""} ce
              mois-ci
            </small>
          )}
        </p>
        {plus ? (
          <button className="btn outline" type="button" onClick={async () => setError((await openPortal()) ?? "")}>
            Gérer mon abonnement
          </button>
        ) : (
          <a className="btn green" href="#tarifs">
            Passer à Fineoption+
          </a>
        )}
        <button className="acct-out" type="button" onClick={() => void signOut()}>
          Se déconnecter
        </button>
        {error && <p className="form-error">{error}</p>}
      </div>
    </details>
  );
}
