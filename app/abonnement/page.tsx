import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getPlan } from "@/lib/plans";
import { SumUpPayment } from "@/components/SumUpPayment";

export const metadata = { title: "Paiement — FinOptim" };

export default async function Abonnement({ searchParams }: { searchParams: Promise<{ offre?: string }> }) {
  const user = await getCurrentUser();
  const { offre } = await searchParams;
  if (!user) redirect(`/connexion?suite=${encodeURIComponent(`/abonnement?offre=${offre ?? ""}`)}`);
  const plan = getPlan(offre);
  if (!plan) redirect("/compte");
  if (user.subscriptionStatus === "active") redirect("/compte");

  return (
    <main className="container account">
      <Link href="/compte" className="btn btn-ghost" style={{ alignSelf: "flex-start" }}>← Retour</Link>
      <div className="card">
        <h1 style={{ marginTop: 0, fontSize: "1.5rem" }}>Abonnement {plan.name}</h1>
        <p style={{ margin: 0 }}>
          <strong>{plan.priceLabel} par mois</strong>, débités aujourd&apos;hui puis chaque mois à la même date.
        </p>
        <p className="muted" style={{ marginTop: 6 }}>
          Sans engagement : résiliez quand vous voulez depuis votre compte, l&apos;accès reste ouvert jusqu&apos;à la fin du mois payé.
        </p>
        <SumUpPayment planId={plan.id} />
        <p className="muted" style={{ fontSize: ".85rem", marginBottom: 0 }}>
          Paiement sécurisé par SumUp. En validant, vous autorisez FinOptim à débiter cette carte chaque mois jusqu&apos;à
          votre résiliation. Votre numéro de carte n&apos;est jamais transmis à FinOptim.
        </p>
      </div>
    </main>
  );
}
