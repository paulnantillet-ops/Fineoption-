import Link from "next/link";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";
import { PricingCards } from "@/components/PricingCards";
import { getCurrentUser } from "@/lib/auth";

const FEATURES = [
  { icon: "🛒", title: "Courses au meilleur prix", text: "Donnez votre budget : l'agent compare les promos des magasins autour de vous et vous sort la liste, magasin par magasin." },
  { icon: "✈️", title: "Vacances dans votre budget", text: "Transport, logement, repas, activités : il compare plusieurs destinations et vous dit laquelle vous en donne le plus." },
  { icon: "📱", title: "Achats et abonnements", text: "Forfait, électroménager, assurance, énergie : il trouve l'offre la moins chère pour le même usage." },
  { icon: "🧮", title: "Des chiffres exacts", text: "Prix au kilo, coût total, économies réalisées : tout est calculé, jamais estimé au hasard." },
  { icon: "🧠", title: "Il vous connaît", text: "Votre ville, vos magasins, votre foyer, vos habitudes sont mémorisés : plus besoin de tout réexpliquer." },
  { icon: "💶", title: "Les grandes décisions aussi", text: "Crédit, épargne, achat immobilier : chaque option chiffrée, avec l'écart en euros." },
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
            <h1>Chaque euro dépensé au mieux.</h1>
            <p className="lead">
              Dites ce que vous voulez faire et votre budget : courses, vacances, achat, crédit. L&apos;agent IA cherche les
              meilleures offres autour de vous et vous dit exactement quoi faire.
            </p>
            <div className="hero-cta">
              <Link href={user ? "/dashboard" : "/inscription"} className="btn">Commencer maintenant</Link>
              <a href="#tarifs" className="btn btn-ghost">Voir les tarifs</a>
            </div>
          </div>
          <div className="card demo" aria-label="Exemple de conversation">
            <div className="q">J&apos;ai 40 € pour les courses de la semaine, pour 2.</div>
            <div className="a">
              <strong>Votre panier : 38,60 €</strong> <span className="muted" style={{ fontSize: ".8rem" }}>(exemple illustratif)</span>
              <table>
                <tbody>
                  <tr><th>Magasin</th><th>Articles</th><th>Total</th></tr>
                  <tr><td>Lidl</td><td>Légumes, pâtes, œufs, lait</td><td>24,10 €</td></tr>
                  <tr><td>Carrefour Market</td><td>Poulet (promo -34 %)</td><td>9,80 €</td></tr>
                  <tr><td>Too Good To Go</td><td>Panier boulangerie</td><td>4,70 €</td></tr>
                </tbody>
              </table>
              <span className="muted">→ Il vous reste 1,40 €, et vous économisez 11,20 € par rapport à votre panier habituel.</span>
            </div>
          </div>
        </section>

        <section className="block">
          <h2>Un expert du bon plan, dans votre poche</h2>
          <p className="sub">Du quotidien aux grandes décisions : demandez comme à un ami qui connaît tous les bons prix.</p>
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
          <p className="sub" style={{ textAlign: "center" }}>Quelques courses bien optimisées remboursent l&apos;abonnement.</p>
          <PricingCards loggedIn={!!user} currentPlan={user?.subscriptionStatus === "active" ? user.plan : null} />
        </section>
      </main>
      <Footer />
    </>
  );
}
