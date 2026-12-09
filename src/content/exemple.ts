import type { FineResult, SearchRequest } from "@/lib/schema";

/** Exemple montré avant la première recherche. Les prix sont des estimations, sans source. */
export const EXEMPLE_DEMANDE: SearchRequest = {
  besoin: "Partir 3 jours à Barcelone en mars, à deux",
  budget: 400,
  ville: "Nantes",
};

export const EXEMPLE_RESULTAT: FineResult = {
  verdict: "Vol direct en semaine et hôtel 2 étoiles : le meilleur rapport qualité-prix, environ 290 € à deux.",
  horsPerimetre: false,
  options: [
    {
      nom: "Vol direct et hôtel 2★",
      detail: "Vols aller-retour Nantes–Barcelone pour deux en semaine, 2 nuits d’hôtel.",
      prix: 290,
      prixVerifie: false,
      pourquoi: "Rapide, central, et il reste de quoi manger et visiter.",
      enseigne: "Comparateur de vols, puis Booking",
      lieu: "Hôtel 2 étoiles, quartier de l’Eixample",
      adresse: "",
      ville: "Barcelone",
      proche: false,
      enLigne: false,
      sources: [],
    },
    {
      nom: "Vol et auberge de jeunesse",
      detail: "Mêmes vols, chambre privée en auberge pendant 2 nuits.",
      prix: 250,
      prixVerifie: false,
      pourquoi: "40 € de moins, mais salle de bain souvent partagée.",
      enseigne: "Booking ou Hostelworld",
      lieu: "Auberge de jeunesse, chambre privée",
      adresse: "",
      ville: "Barcelone, quartier de Gràcia",
      proche: false,
      enLigne: false,
      sources: [],
    },
    {
      nom: "Train via Paris et hôtel",
      detail: "TGV Nantes–Paris puis Paris–Barcelone, même hôtel 2★.",
      prix: 430,
      prixVerifie: false,
      pourquoi: "Plus de 9 heures de trajet par sens.",
      enseigne: "SNCF Connect",
      lieu: "Gare de Barcelone-Sants",
      adresse: "",
      ville: "Barcelone",
      proche: false,
      enLigne: false,
      sources: [],
    },
  ],
  astuces: [
    "Pars un mardi ou un mercredi : les vols sont souvent moins chers qu’en week-end.",
    "Voyage avec un seul bagage cabine : la soute coûte souvent 30 à 50 € par trajet.",
    "À midi, prends le « menú del día » : entrée, plat et dessert à prix fixe.",
  ],
  alertes: [],
};

/** Idées de recherche proposées sous la barre de recherche. */
export const IDEES: { label: string; demande: SearchRequest }[] = [
  { label: "Courses", demande: { besoin: "Faire les courses de la semaine pour deux personnes", budget: 70, ville: "Nantes" } },
  { label: "Vacances", demande: EXEMPLE_DEMANDE },
  { label: "Hôtel", demande: { besoin: "Une nuit d’hôtel à Paris, près de la tour Eiffel", budget: 120, ville: "Paris" } },
  { label: "Concert", demande: { besoin: "Aller voir un concert de rap à Paris ce printemps", budget: 90, ville: "Nantes" } },
  { label: "Essence", demande: { besoin: "Faire le plein de 50 litres de gazole", budget: 110, ville: "Nantes" } },
  { label: "Téléphone", demande: { besoin: "Acheter un iPhone pas cher en bon état", budget: 350, ville: "Nantes" } },
  { label: "Resto", demande: { besoin: "Un resto sympa pour un anniversaire à six", budget: 150, ville: "Nantes" } },
  { label: "Cadeau", demande: { besoin: "Un cadeau de Noël pour ma mère", budget: 50, ville: "Nantes" } },
];
