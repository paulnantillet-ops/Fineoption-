import type { FineLigne, FineOption, FineResult, SearchRequest } from "@/lib/schema";

/**
 * Exemples montrés avant la première recherche.
 * Les prix sont des estimations d'après les tarifs habituels, sans source : le site les affiche « Prix estimé ».
 */

const l = (article: string, precision: string, quantite: string, prix: number): FineLigne => ({
  article,
  precision,
  quantite,
  prix,
  verifie: false,
});

const option = (fields: Partial<FineOption> & Pick<FineOption, "nom" | "lignes">): FineOption => ({
  detail: "",
  prix: Math.round(fields.lignes.reduce((total, ligne) => total + ligne.prix, 0) * 100) / 100,
  prixVerifie: false,
  pourquoi: "",
  enseigne: "",
  lieu: "",
  adresse: "",
  ville: "",
  proche: false,
  enLigne: false,
  quand: "",
  reservations: [],
  sources: [],
  ...fields,
});

const courses: { demande: SearchRequest; resultat: FineResult; legende: string } = {
  legende: "Exemple de réponse : les courses de la semaine pour deux, à Nantes.",
  demande: { besoin: "Faire les courses de la semaine pour deux personnes", budget: 70, ville: "Nantes", dates: "" },
  resultat: {
    verdict: "Fais tes courses chez Lidl avec cette liste de 18 produits : environ 50 € pour la semaine à deux.",
    horsPerimetre: false,
    options: [
      option({
        nom: "Liste complète chez Lidl",
        detail: "De quoi faire 14 repas et les petits-déjeuners pour deux.",
        pourquoi: "Les prix les plus bas sur l’essentiel, en marque Lidl.",
        enseigne: "Lidl",
        lieu: "Lidl",
        ville: "Nantes",
        proche: true,
        lignes: [
          l("Pâtes 1 kg", "marque Lidl", "", 1.15),
          l("Riz long 1 kg", "marque Lidl", "", 1.49),
          l("Lentilles vertes 500 g", "", "", 1.35),
          l("Thon au naturel 3 × 140 g", "", "", 3.29),
          l("Tomates concassées 400 g", "", "x3", 1.65),
          l("Œufs plein air", "", "x12", 3.19),
          l("Lait demi-écrémé 1 L", "", "x6", 5.64),
          l("Yaourts nature", "", "x8", 1.25),
          l("Emmental râpé 200 g", "", "", 1.79),
          l("Filets de poulet 1 kg", "rayon boucherie", "", 11.49),
          l("Pommes de terre 2,5 kg", "", "", 2.99),
          l("Carottes 1 kg", "", "", 1.19),
          l("Pommes 1,5 kg", "", "", 2.79),
          l("Bananes 1 kg", "", "", 1.59),
          l("Poêlée de légumes surgelés 1 kg", "", "", 1.95),
          l("Pain de mie complet", "", "", 1.19),
          l("Beurre doux 250 g", "", "", 2.35),
          l("Café moulu 250 g", "", "", 3.79),
        ],
      }),
      option({
        nom: "Même liste en drive Leclerc",
        detail: "Tu commandes en ligne et tu récupères tout au drive.",
        pourquoi: "Un peu plus cher, mais rapide et sans achats en trop.",
        enseigne: "E.Leclerc Drive",
        lieu: "E.Leclerc Drive",
        ville: "Nantes",
        proche: true,
        lignes: [
          l("La même liste de 18 produits", "prix habituels du drive, marque Repère", "", 52.4),
          l("Retrait au drive", "gratuit", "", 0),
        ],
      }),
      option({
        nom: "Supérette de quartier",
        detail: "La même liste dans un magasin de proximité.",
        pourquoi: "Pratique en centre-ville, mais environ 25 % plus cher.",
        enseigne: "Carrefour City",
        lieu: "Carrefour City",
        ville: "Nantes centre",
        proche: true,
        lignes: [l("La même liste de 18 produits", "prix de proximité", "", 63.9)],
      }),
    ],
    astuces: [
      "Prends les marques des magasins : souvent bien moins chères que les grandes marques, pour une qualité proche.",
      "Achète le poulet en grand format et congèle une partie.",
      "Regarde les promos de la semaine dans l’appli de l’enseigne avant d’y aller.",
    ],
    alertes: [],
  },
};

const vacances: { demande: SearchRequest; resultat: FineResult; legende: string } = {
  legende: "Exemple de réponse : 3 jours à Barcelone à deux, depuis Nantes, du 9 au 11 mars 2027.",
  demande: { besoin: "Partir 3 jours à Barcelone, à deux", budget: 400, ville: "Nantes", dates: "du 9 au 11 mars 2027" },
  resultat: {
    verdict: "Vols directs en semaine et hôtel 2 étoiles dans l’Eixample : le meilleur rapport qualité-prix, 290 € à deux.",
    horsPerimetre: false,
    options: [
      option({
        nom: "Vols directs et hôtel 2★",
        detail: "Aller-retour Nantes–Barcelone pour deux et 2 nuits d’hôtel.",
        pourquoi: "Rapide, central, et il reste 110 € pour manger et visiter.",
        enseigne: "Vueling ou Volotea, puis Booking",
        lieu: "Hôtel 2 étoiles, quartier de l’Eixample",
        ville: "Barcelone",
        quand: "Du mardi 9 au jeudi 11 mars 2027, 2 nuits",
        lignes: [
          l("Vol aller Nantes → Barcelone", "Vueling ou Volotea, vol direct de 1 h 35, mar. 9 mars, horaires à vérifier", "2 personnes", 72),
          l("Vol retour Barcelone → Nantes", "jeu. 11 mars, horaires à vérifier", "2 personnes", 68),
          l("Chambre double, hôtel 2★ dans l’Eixample", "arrivée mar. 9 mars, départ jeu. 11 mars", "2 nuits", 150),
        ],
        reservations: [
          { type: "vol", nom: "", depart: "Nantes", arrivee: "Barcelone", dateDebut: "2027-03-09", dateFin: "2027-03-11", personnes: 2, chambres: 0 },
          { type: "hotel", nom: "", arrivee: "Eixample, Barcelone", depart: "", dateDebut: "2027-03-09", dateFin: "2027-03-11", personnes: 2, chambres: 1 },
        ],
      }),
      option({
        nom: "Vols directs et auberge",
        detail: "Mêmes vols, chambre privée en auberge de jeunesse.",
        pourquoi: "40 € de moins, mais salle de bain souvent partagée.",
        enseigne: "Booking ou Hostelworld",
        lieu: "Auberge de jeunesse, chambre privée",
        ville: "Barcelone, quartier de Gràcia",
        quand: "Du mardi 9 au jeudi 11 mars 2027, 2 nuits",
        lignes: [
          l("Vols aller-retour directs", "Vueling ou Volotea, 9 et 11 mars, horaires à vérifier", "2 personnes", 140),
          l("Chambre privée en auberge de jeunesse", "quartier de Gràcia, salle de bain partagée", "2 nuits", 110),
        ],
        reservations: [
          { type: "vol", nom: "", depart: "Nantes", arrivee: "Barcelone", dateDebut: "2027-03-09", dateFin: "2027-03-11", personnes: 2, chambres: 0 },
          { type: "hotel", nom: "Auberge de jeunesse", arrivee: "Gràcia, Barcelone", depart: "", dateDebut: "2027-03-09", dateFin: "2027-03-11", personnes: 2, chambres: 1 },
        ],
      }),
      option({
        nom: "Train via Paris et hôtel 2★",
        detail: "TGV Nantes–Paris puis Paris–Barcelone, même hôtel.",
        pourquoi: "Pas d’avion, mais plus de 9 heures de trajet par sens et 30 € au-dessus du budget.",
        enseigne: "SNCF Connect",
        lieu: "Gare de Barcelone-Sants",
        ville: "Barcelone",
        quand: "Du mardi 9 au jeudi 11 mars 2027, 2 nuits",
        lignes: [
          l("Train aller Nantes → Paris → Barcelone", "mar. 9 mars, environ 9 h de trajet", "2 personnes", 140),
          l("Train retour Barcelone → Paris → Nantes", "jeu. 11 mars", "2 personnes", 140),
          l("Chambre double, hôtel 2★ dans l’Eixample", "arrivée mar. 9 mars, départ jeu. 11 mars", "2 nuits", 150),
        ],
        reservations: [
          { type: "train", nom: "", depart: "Nantes", arrivee: "Barcelone", dateDebut: "2027-03-09", dateFin: "2027-03-11", personnes: 2, chambres: 0 },
          { type: "hotel", nom: "", arrivee: "Eixample, Barcelone", depart: "", dateDebut: "2027-03-09", dateFin: "2027-03-11", personnes: 2, chambres: 1 },
        ],
      }),
    ],
    astuces: [
      "Pars un mardi ou un mercredi : les vols sont souvent moins chers qu’en week-end.",
      "Voyage avec un seul bagage cabine : la soute coûte souvent 30 à 50 € par trajet.",
      "À midi, prends le « menú del día » : entrée, plat et dessert à prix fixe.",
    ],
    alertes: [],
  },
};

export const EXEMPLES = { courses, vacances };
export type ExempleCle = keyof typeof EXEMPLES;
export const EXEMPLE_INITIAL: ExempleCle = "courses";

/** Idées de recherche proposées sous la barre de recherche. */
export const IDEES: { label: string; demande: SearchRequest; exemple?: ExempleCle }[] = [
  { label: "Courses", demande: courses.demande, exemple: "courses" },
  { label: "Vacances", demande: vacances.demande, exemple: "vacances" },
  {
    label: "Hôtel",
    demande: { besoin: "Une nuit d’hôtel à Paris près de la tour Eiffel, pour deux", budget: 150, ville: "Paris", dates: "nuit du samedi 19 décembre" },
  },
  {
    label: "Concert",
    demande: { besoin: "Aller voir un concert de rap à Paris", budget: 90, ville: "Nantes", dates: "un samedi de mars" },
  },
  { label: "Essence", demande: { besoin: "Faire le plein de 50 litres de gazole", budget: 110, ville: "Nantes", dates: "" } },
  { label: "Téléphone", demande: { besoin: "Acheter un iPhone pas cher en bon état", budget: 350, ville: "Nantes", dates: "" } },
  {
    label: "Resto",
    demande: { besoin: "Un resto sympa pour un anniversaire à six", budget: 150, ville: "Nantes", dates: "samedi soir" },
  },
  {
    label: "Cadeau",
    demande: { besoin: "Un cadeau de Noël pour ma mère", budget: 50, ville: "Nantes", dates: "avant le 24 décembre" },
  },
];
