import { z } from "zod";

/** Ce que le site envoie au serveur pour une recherche. */
export const searchRequestSchema = z.object({
  besoin: z.string().trim().min(3).max(300),
  budget: z.coerce.number().int().positive().max(1_000_000),
  ville: z.string().trim().max(80).default(""),
});
export type SearchRequest = z.infer<typeof searchRequestSchema>;

export const sourceSchema = z.object({
  titre: z.string(),
  url: z.string(),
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
