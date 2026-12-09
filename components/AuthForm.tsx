"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const body = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setLoading(false);
    if (!res.ok) {
      setError((await res.json().catch(() => null))?.error ?? "Erreur inattendue.");
      return;
    }
    const next = params.get("suite");
    const offre = params.get("offre");
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : offre ? `/abonnement?offre=${offre}` : "/dashboard");
    router.refresh();
  }

  return (
    <form className="card auth-card" onSubmit={onSubmit}>
      <h1>{mode === "login" ? "Connexion" : "Créer un compte"}</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        {mode === "login" ? "Retrouvez votre agent financier." : "Quelques secondes pour commencer."}
      </p>
      {mode === "register" && (
        <>
          <label htmlFor="name">Prénom</label>
          <input id="name" name="name" autoComplete="given-name" />
        </>
      )}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" required autoComplete="email" />
      <label htmlFor="password">Mot de passe</label>
      <input
        id="password"
        name="password"
        type="password"
        required
        minLength={mode === "register" ? 8 : undefined}
        autoComplete={mode === "login" ? "current-password" : "new-password"}
      />
      {error && <p className="error">{error}</p>}
      <button className="btn btn-block" style={{ marginTop: 20 }} disabled={loading}>
        {loading ? "Patientez…" : mode === "login" ? "Se connecter" : "Créer mon compte"}
      </button>
      <p className="muted" style={{ fontSize: ".9rem", textAlign: "center", marginBottom: 0 }}>
        {mode === "login" ? (
          <>Pas encore de compte ? <Link href="/inscription">Inscription</Link></>
        ) : (
          <>Déjà inscrit ? <Link href="/connexion">Connexion</Link></>
        )}
      </p>
    </form>
  );
}
