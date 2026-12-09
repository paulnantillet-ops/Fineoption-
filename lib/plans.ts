export type PlanId = "essentiel" | "premium";

export interface Plan {
  id: PlanId;
  name: string;
  priceLabel: string;
  /** Prix mensuel TTC en euros, débité par SumUp */
  amount: number;
  monthlyQuestions: number;
  features: string[];
  highlighted?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "essentiel",
    name: "Essentiel",
    priceLabel: "9,90 €",
    amount: 9.9,
    monthlyQuestions: 150,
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
    amount: 24.9,
    monthlyQuestions: 1000,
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
