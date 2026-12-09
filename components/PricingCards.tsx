import { PLANS } from "@/lib/plans";

export function PricingCards({ loggedIn, currentPlan }: { loggedIn: boolean; currentPlan?: string | null }) {
  return (
    <div className="pricing">
      {PLANS.map((p) => (
        <div key={p.id} className={`card price-card ${p.highlighted ? "highlight" : ""}`}>
          {p.highlighted && <span className="badge">Le plus choisi</span>}
          <h3 style={{ margin: 0 }}>{p.name}</h3>
          <div className="price">
            {p.priceLabel} <small>/ mois</small>
          </div>
          <p className="muted" style={{ margin: 0 }}>Sans engagement, résiliable en un clic.</p>
          <ul>
            {p.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {currentPlan === p.id ? (
            <button className="btn btn-ghost btn-block" disabled>Votre offre actuelle</button>
          ) : loggedIn ? (
            <a href={`/abonnement?offre=${p.id}`} className={`btn btn-block ${p.highlighted ? "" : "btn-ghost"}`}>
              Choisir {p.name}
            </a>
          ) : (
            <a href={`/inscription?offre=${p.id}`} className={`btn btn-block ${p.highlighted ? "" : "btn-ghost"}`}>
              Choisir {p.name}
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
