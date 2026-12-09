import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlan, PLANS } from "@/lib/plans";
import { getUsage, quotaFor } from "@/lib/usage";
import { PricingCards } from "@/components/PricingCards";

export const metadata = { title: "Mon compte — FinOptim" };

const STATUS: Record<string, string> = {
  active: "Actif",
  past_due: "Paiement refusé, nouvel essai prévu",
  canceled: "Résilié",
};
const PAY_STATUS: Record<string, string> = { PAID: "Payé", FAILED: "Refusé", PENDING: "En cours", EXPIRED: "Expiré" };
const fmtDate = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
const fmtEur = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

export default async function Compte() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?suite=/compte");
  const plan = getPlan(user.plan);
  const nextPlan = getPlan(user.nextPlan);
  const used = await getUsage(user.id);
  const profile = JSON.parse(user.financialProfile);
  const subscribed = user.subscriptionStatus === "active" || user.subscriptionStatus === "past_due";
  const payments = await db.payment.findMany({
    where: { userId: user.id, status: { not: "PENDING" } },
    orderBy: { createdAt: "desc" },
    take: 12,
  });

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
        <div className="row"><span className="muted">Offre</span><span>{subscribed && plan ? `${plan.name} · ${plan.priceLabel}/mois` : "Aucune"}</span></div>
        <div className="row">
          <span className="muted">Statut</span>
          <span>{user.subscriptionStatus ? STATUS[user.subscriptionStatus] ?? user.subscriptionStatus : "Non abonné"}</span>
        </div>
        {subscribed && user.currentPeriodEnd && (
          <div className="row">
            <span className="muted">{user.cancelAtPeriodEnd ? "Accès jusqu'au" : "Prochain paiement"}</span>
            <span>{fmtDate(user.currentPeriodEnd)}</span>
          </div>
        )}
        {subscribed && user.cardLast4 && (
          <div className="row"><span className="muted">Carte</span><span>•••• {user.cardLast4}</span></div>
        )}
        {nextPlan && subscribed && !user.cancelAtPeriodEnd && (
          <div className="row"><span className="muted">Au prochain renouvellement</span><span>Passage à {nextPlan.name}</span></div>
        )}
        <div className="row"><span className="muted">Demandes ce mois-ci</span><span>{used} / {quotaFor(user.plan)}</span></div>

        {subscribed && (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
            {user.subscriptionStatus === "past_due" && plan && (
              <Link href={`/abonnement?offre=${plan.id}`} className="btn">Payer avec une autre carte</Link>
            )}
            {!user.cancelAtPeriodEnd && (
              <form action="/api/billing/manage" method="post" style={{ display: "flex", gap: 8 }}>
                <input type="hidden" name="action" value="change" />
                <select name="plan" defaultValue={user.nextPlan ?? user.plan ?? ""} aria-label="Offre"
                  style={{ font: "inherit", padding: "8px 10px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)" }}>
                  {PLANS.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.priceLabel}/mois</option>)}
                </select>
                <button className="btn btn-ghost">Changer d&apos;offre</button>
              </form>
            )}
            <form action="/api/billing/manage" method="post">
              <input type="hidden" name="action" value={user.cancelAtPeriodEnd ? "resume" : "cancel"} />
              <button className="btn btn-ghost">{user.cancelAtPeriodEnd ? "Reprendre l'abonnement" : "Résilier"}</button>
            </form>
          </div>
        )}
        {subscribed && !user.cancelAtPeriodEnd && (
          <p className="muted" style={{ fontSize: ".85rem", marginBottom: 0 }}>
            Un changement d&apos;offre prend effet au prochain renouvellement. Une résiliation garde l&apos;accès jusqu&apos;à la fin du mois payé.
          </p>
        )}
      </div>

      {!subscribed && (
        <div>
          <h2 style={{ fontSize: "1.2rem" }}>Choisir une offre</h2>
          <PricingCards loggedIn currentPlan={null} />
        </div>
      )}

      {payments.length > 0 && (
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Paiements</h2>
          {payments.map((p) => (
            <div key={p.id} className="row">
              <span>{fmtDate(p.createdAt)} · {getPlan(p.plan)?.name}</span>
              <span>{fmtEur(p.amount)} · {PAY_STATUS[p.status] ?? p.status}</span>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Ce que l&apos;agent sait de vous</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Mis à jour par l&apos;agent au fil de vos conversations. Demandez-lui de corriger ou d&apos;oublier une information.
        </p>
        {Object.keys(profile).length ? <pre className="profile-pre">{JSON.stringify(profile, null, 2)}</pre> : <p>Rien pour l&apos;instant.</p>}
      </div>
    </main>
  );
}
