import { z } from "zod";

/** Ce que le site envoie au serveur pour une recherche. */
export const searchRequestSchema = z.object({
  besoin: z.string().trim().min(3).max(300),
  budget: z.coerce.number().int().positive().max(1_000_000),
  ville: z.string().trim().max(80).default(""),
  /** Dates souhaitées, en texte libre (ex. « du 10 au 12 mars »). */
  dates: z.string().trim().max(80).default(""),
});
export type SearchRequest = z.infer<typeof searchRequestSchema>;

export const sourceSchema = z.object({
  titre: z.string(),
  url: z.string(),
});

/** Une ligne du détail : un produit de la liste de courses, un vol, une nuit d'hôtel, un billet… */
export const ligneSchema = z.object({
  article: z.string(),
  precision: z.string(),
  quantite: z.string(),
  prix: z.number(),
  verifie: z.boolean(),
});

export const RESERVATION_TYPES = ["vol", "hotel", "train", "autre"] as const;

/** Ce qu'il faut pour préparer un lien de réservation aux bonnes dates. */
export const reservationSchema = z.object({
  type: z.enum(RESERVATION_TYPES),
  nom: z.string(),
  depart: z.string(),
  arrivee: z.string(),
  dateDebut: z.string(),
  dateFin: z.string(),
  personnes: z.number(),
  chambres: z.number(),
});

export const optionSchema = z.object({
  nom: z.string(),
  detail: z.string(),
  prix: z.number(),
  prixVerifie: z.boolean(),
  pourquoi: z.string(),
  enseigne: z.string(),
  lieu: z.string(),
  adresse: z.string(),
  ville: z.string(),
  proche: z.boolean(),
  enLigne: z.boolean(),
  quand: z.string(),
  lignes: z.array(ligneSchema),
  reservations: z.array(reservationSchema),
  sources: z.array(sourceSchema),
});

/** Le résultat que l'IA renvoie avec l'outil donner_resultat. */
export const resultSchema = z.object({
  verdict: z.string(),
  horsPerimetre: z.boolean(),
  options: z.array(optionSchema),
  astuces: z.array(z.string()),
  alertes: z.array(z.string()),
});

export type FineSource = z.infer<typeof sourceSchema>;
export type FineLigne = z.infer<typeof ligneSchema>;
export type FineReservation = z.infer<typeof reservationSchema>;
export type FineOption = z.infer<typeof optionSchema>;
export type FineResult = z.infer<typeof resultSchema>;

/** Le quota de recherches d'un compte, renvoyé au site. */
export type Usage = {
  plan: "free" | "plus";
  used: number;
  limit: number;
  remaining: number;
  email: string | null;
};

/** Les messages que /api/search envoie au fil de l'eau, un objet JSON par ligne. */
export type SearchEvent =
  | { type: "status"; text: string }
  | { type: "search"; query: string }
  | { type: "result"; result: FineResult; usage: Usage }
  | { type: "error"; code: string };
