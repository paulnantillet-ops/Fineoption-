export type PlanId = "essentiel" | "premium";

export interface Plan {
  id: PlanId;
  name: string;
  priceLabel: string;
  monthlyQuestions: number;
  features: string[];
  stripePriceEnv: string;
  highlighted?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "essentiel",
    name: "Essentiel",
    priceLabel: "9,90 €",
    monthlyQuestions: 150,
    stripePriceEnv: "STRIPE_PRICE_ESSENTIEL",
    features: [
      "150 demandes par mois",
      "Courses, vacances, achats, abonnements",
      "Recherche des offres et promos près de chez vous",
      "Budget, épargne, crédits",
    ],
  },
  {
    id: "premium",
    name: "Premium",
    priceLabel: "24,90 €",
    monthlyQuestions: 1000,
    stripePriceEnv: "STRIPE_PRICE_PREMIUM",
    highlighted: true,
    features: [
      "1 000 demandes par mois",
      "Tout Essentiel inclus",
      "Idéal pour optimiser toutes les dépenses du foyer",
      "Grandes décisions : immobilier, crédit, placements",
    ],
  },
];

export function getPlan(id: string | null | undefined): Plan | undefined {
  return PLANS.find((p) => p.id === id);
}

export function planFromPriceId(priceId: string | undefined): PlanId | undefined {
  if (!priceId) return undefined;
  return PLANS.find((p) => process.env[p.stripePriceEnv] === priceId)?.id;
}
