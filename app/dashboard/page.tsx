import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, hasActiveSubscription } from "@/lib/auth";
import { getUsage, quotaFor } from "@/lib/usage";
import { PricingCards } from "@/components/PricingCards";
import { Chat } from "@/components/Chat";

export const metadata = { title: "Agent — FinOptim" };

export default async function Dashboard() {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion?suite=/dashboard");

  if (!hasActiveSubscription(user)) {
    return (
      <main className="container">
        <div className="paywall">
          <h1>Activez votre agent financier</h1>
          <p className="muted">Choisissez une offre pour accéder à l&apos;agent. Sans engagement.</p>
        </div>
        <PricingCards loggedIn currentPlan={null} />
        <p style={{ textAlign: "center", marginTop: 24 }}>
          <Link href="/compte" className="btn btn-link">Mon compte</Link>
        </p>
      </main>
    );
  }

  return <Chat userName={user.name} used={await getUsage(user.id)} quota={quotaFor(user.plan)} />;
}
