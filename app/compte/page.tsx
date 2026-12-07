import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, hasActiveSubscription } from "@/lib/auth";
import { getPlan } from "@/lib/plans";
import { getUsage, quotaFor } from "@/lib/usage";
import { PricingCards } from "@/components/PricingCards";

export const metadata = { title: "Mon compte — FinOptim" };

const STATUS: Record<string, string> = {
  active: "Actif",
  trialing: "Période d'essai",
  past_due: "Paiement en retard",
  unpaid: "Impayé",
  canceled: "Résilié",
  incomplete: "Paiement incomplet",
};

export default async function Compte() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?suite=/compte");
  const plan = getPlan(user.plan);
  const used = await getUsage(user.id);
  const profile = JSON.parse(user.financialProfile);

  return (
    <main className="container account">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link href="/dashboard" className="btn btn-ghost">← Retour à l&apos;agent</Link>
        <form action="/api/auth/logout" method="post">
          <button className="btn btn-link">Se déconnecter</button>
        </form>
      </div>
      <h1 style={{ margin: 0 }}>Mon compte</h1>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Abonnement</h2>
        <div className="row"><span className="muted">Email</span><span>{user.email}</span></div>
        <div className="row"><span className="muted">Offre</span><span>{plan?.name ?? "Aucune"}</span></div>
        <div className="row">
          <span className="muted">Statut</span>
          <span>{user.subscriptionStatus ? STATUS[user.subscriptionStatus] ?? user.subscriptionStatus : "Non abonné"}</span>
        </div>
        {user.currentPeriodEnd && (
          <div className="row"><span className="muted">Prochaine échéance</span><span>{user.currentPeriodEnd.toLocaleDateString("fr-FR")}</span></div>
        )}
        <div className="row"><span className="muted">Questions ce mois-ci</span><span>{used} / {quotaFor(user.plan)}</span></div>
        {user.stripeCustomerId && (
          <form action="/api/stripe/portal" method="post" style={{ marginTop: 16 }}>
            <button className="btn btn-ghost">Gérer mon abonnement et mes factures</button>
          </form>
        )}
      </div>

      {!hasActiveSubscription(user) || !user.subscriptionStatus ? (
        <div>
          <h2 style={{ fontSize: "1.2rem" }}>Choisir une offre</h2>
          <PricingCards loggedIn currentPlan={null} />
        </div>
      ) : null}

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Ce que l&apos;agent sait de vous</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Mis à jour par l&apos;agent au fil de vos conversations. Demandez-lui de corriger ou d&apos;oublier une information.
        </p>
        {Object.keys(profile).length ? (
          <pre className="profile-pre">{JSON.stringify(profile, null, 2)}</pre>
        ) : (
          <p>Rien pour l&apos;instant.</p>
        )}
      </div>
    </main>
  );
}
