/**
 * Bons plans affichés sur la page d'accueil.
 * Pour les mettre à jour : change le texte, les chiffres, les sources et la date ci-dessous.
 */
export const BONS_PLANS_VERIFIES_LE = "9 décembre 2026";

export type BonPlan = {
  chiffre: string;
  titre: string;
  texte: string;
  sources: { titre: string; url: string }[];
};

export const bonsPlans: BonPlan[] = [
  {
    chiffre: "6 janvier",
    titre: "Début des soldes d’hiver 2027",
    texte:
      "Du mercredi 6 janvier à 8 h au mardi 2 février inclus. En Moselle, Meurthe-et-Moselle, Meuse et dans les Vosges : du 2 au 29 janvier.",
    sources: [
      { titre: "tpeactu.fr", url: "https://tpeactu.fr/2026/10/15/soldes-hiver-2027-dates-france-luxembourg/" },
      {
        titre: "règles officielles",
        url: "https://www.entreprises.gouv.fr/fr/commerce-et-artisanat/ventes-reglementees/soldes",
      },
    ],
  },
  {
    chiffre: "2,047 €",
    titre: "Le litre de gazole, plus cher que le SP95-E10",
    texte:
      "Moyennes en France le lundi 7 décembre 2026 : gazole 2,047 €, SP95-E10 1,919 €, SP98 2,023 €, E85 0,886 € le litre. Compare les stations autour de toi avant de faire le plein.",
    sources: [
      {
        titre: "Roole",
        url: "https://media.roole.fr/quotidien/au-volant/prix-des-carburants-voici-les-tarifs-en-france-ce-lundi-7-decembre-2026",
      },
      { titre: "prix-carburants.gouv.fr", url: "https://www.prix-carburants.gouv.fr/" },
    ],
  },
  {
    chiffre: "2 juillet",
    titre: "Les trains jusqu’à l’été 2027 sont en vente",
    texte:
      "Depuis le 12 novembre, les TGV INOUI sont en vente pour voyager du 7 janvier au 2 juillet 2027, et les Intercités jusqu’au 31 mars. Réserver tôt aide souvent à payer moins cher.",
    sources: [
      {
        titre: "SNCF Connect",
        url: "https://www.sncf-connect.com/fr-fr/article/l-ouverture-des-ventes-d-hiver-et-de-printemps-ete-2027",
      },
    ],
  },
];
