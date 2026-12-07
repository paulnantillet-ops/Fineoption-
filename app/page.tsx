import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { PricingCards } from "@/components/PricingCards";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  { icon: "🧮", title: "Des chiffres, pas des opinions", text: "Chaque recommandation repose sur des calculs exacts : intérêts composés, VAN, TRI, tableaux d'amortissement, fiscalité." },
  { icon: "⚖️", title: "Toutes vos options comparées", text: "Rembourser ou investir ? LOA ou achat ? Louer ou acheter ? L'agent modélise chaque scénario et chiffre l'écart." },
  { icon: "🧠", title: "Il connaît votre situation", text: "Votre profil financier est mémorisé : revenus, crédits, épargne, objectifs. Plus besoin de tout réexpliquer." },
  { icon: "🔎", title: "Données à jour", text: "Taux du Livret A, barèmes fiscaux, taux de crédit : l'agent vérifie les chiffres actuels et cite ses sources." },
  { icon: "🛡️", title: "Priorités saines", text: "Épargne de précaution, dettes chères d'abord, investissement diversifié à frais bas. Jamais de produit miracle." },
  { icon: "🔒", title: "Vos données protégées", text: "Aucun accès à vos comptes bancaires, aucune donnée revendue. Vous décidez de ce que vous partagez." },
];

export default async function Home() {
  const user = await getCurrentUser();
  return (
    <>
      <Nav />
      <main className="container">
        <section className="hero">
          <div>
            <span className="eyebrow">Agent IA financier · propulsé par Claude</span>
            <h1>Le meilleur choix financier, à chaque décision.</h1>
            <p className="lead">
              FinOptim est un agent IA qui analyse votre situation, simule chaque option et vous dit, chiffres à l&apos;appui,
              ce qui vous fait gagner le plus — pour le prix d&apos;un abonnement mensuel.
            </p>
            <div className="hero-cta">
              <Link href={user ? "/dashboard" : "/inscription"} className="btn">Commencer maintenant</Link>
              <a href="#tarifs" className="btn btn-ghost">Voir les tarifs</a>
            </div>
          </div>
          <div className="card demo" aria-label="Exemple de conversation">
            <div className="q">J&apos;ai 20 000 € de côté. Je rembourse par anticipation mon prêt immo à 3,9 % ou j&apos;investis ?</div>
            <div className="a">
              <strong>Sur 15 ans, avec vos hypothèses :</strong> <span className="muted" style={{ fontSize: ".8rem" }}>(exemple illustratif)</span>
              <table>
                <tbody>
                  <tr><th>Option</th><th>Gain net estimé</th></tr>
                  <tr><td>Remboursement anticipé</td><td>+ 14 720 €</td></tr>
                  <tr><td>ETF monde (PEA, 6 %)</td><td className="win">+ 21 380 €</td></tr>
                  <tr><td>Livret A</td><td>+ 7 950 €</td></tr>
                </tbody>
              </table>
              <span className="muted">→ Investir l&apos;emporte si le rendement dépasse 4,6 %/an. Si votre épargne de précaution est
              incomplète, commencez par elle.</span>
            </div>
          </div>
        </section>

        <section className="block">
          <h2>Un expert disponible pour chaque choix</h2>
          <p className="sub">Épargne, crédit, immobilier, budget, dettes, retraite : posez votre question comme à un conseiller.</p>
          <div className="grid3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card feature">
                <div className="icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="block" id="tarifs">
          <h2 style={{ textAlign: "center" }}>Un abonnement simple</h2>
          <p className="sub" style={{ textAlign: "center" }}>Une seule bonne décision rembourse des années d&apos;abonnement.</p>
          <PricingCards loggedIn={!!user} currentPlan={user?.subscriptionStatus === "active" ? user.plan : null} />
        </section>
      </main>
      <Footer />
    </>
  );
}
