import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  analyzeBudget,
  compareOptions,
  debtStrategy,
  projectSavings,
  rentVsBuy,
  simulateLoan,
} from "./finance";

const pct = (d: string) => z.number().min(-100).max(100).describe(d);
const eur = (d: string) => z.number().min(0).describe(d);

interface ToolContext {
  userId: string;
}

interface ToolDef<S extends z.ZodObject> {
  name: string;
  description: string;
  schema: S;
  run: (input: z.infer<S>, ctx: ToolContext) => Promise<unknown> | unknown;
}

function tool<S extends z.ZodObject>(def: ToolDef<S>) {
  return def;
}

const TOOLS = [
  tool({
    name: "lire_profil_financier",
    description:
      "Lit le profil financier mémorisé de l'utilisateur (revenus, charges, patrimoine, objectifs, tolérance au risque, situation familiale, etc.). À appeler au début de chaque nouvelle conversation avant de conseiller.",
    schema: z.object({}),
    run: async (_input, ctx) => {
      const u = await db.user.findUnique({ where: { id: ctx.userId }, select: { financialProfile: true } });
      const profile = JSON.parse(u?.financialProfile ?? "{}");
      return Object.keys(profile).length ? profile : { vide: true, note: "Aucune information mémorisée pour l'instant." };
    },
  }),
  tool({
    name: "mettre_a_jour_profil_financier",
    description:
      "Mémorise de façon durable des faits sur la situation financière de l'utilisateur, pour les conversations futures. Fusionne avec le profil existant : chaque clé fournie remplace l'ancienne valeur ; une valeur null supprime la clé. Utilisez des clés courtes en snake_case (ex. revenus_nets_mensuels, epargne_precaution, credit_immobilier, objectifs, tolerance_risque). Ne stockez jamais de numéros de compte, IBAN, mots de passe ou identifiants.",
    schema: z.object({
      mises_a_jour: z
        .record(z.string(), z.unknown())
        .describe("Objet clé → valeur à fusionner dans le profil"),
    }),
    run: async (input, ctx) => {
      const u = await db.user.findUnique({ where: { id: ctx.userId }, select: { financialProfile: true } });
      const profile: Record<string, unknown> = JSON.parse(u?.financialProfile ?? "{}");
      for (const [k, v] of Object.entries(input.mises_a_jour)) {
        if (v === null) delete profile[k];
        else profile[k] = v;
      }
      profile.derniere_mise_a_jour = new Date().toISOString().slice(0, 10);
      await db.user.update({ where: { id: ctx.userId }, data: { financialProfile: JSON.stringify(profile) } });
      return { ok: true, profil: profile };
    },
  }),
  tool({
    name: "projection_epargne",
    description:
      "Projette la croissance d'une épargne ou d'un investissement avec intérêts composés, versements mensuels, frais, inflation et fiscalité des gains. Utile pour comparer des supports (livret, assurance-vie, PEA, PER...) en appelant l'outil une fois par support.",
    schema: z.object({
      capital_initial: eur("Capital de départ en euros"),
      versement_mensuel: eur("Versement mensuel en euros"),
      rendement_annuel_pct: pct("Rendement annuel brut attendu, en %"),
      frais_annuels_pct: pct("Frais de gestion annuels en %").optional(),
      inflation_annuelle_pct: pct("Inflation annuelle supposée en %").optional(),
      duree_annees: z.number().min(0.25).max(80).describe("Durée en années"),
      fiscalite_gains_pct: pct("Taux d'imposition appliqué aux gains à la sortie, en % (ex. 31,4 pour la flat tax 2026)").optional(),
    }),
    run: (i) => projectSavings(i),
  }),
  tool({
    name: "simulation_pret",
    description:
      "Calcule la mensualité, le coût total d'un crédit amortissable à taux fixe (immobilier, auto, conso) et l'effet d'un remboursement anticipé mensuel.",
    schema: z.object({
      montant: eur("Capital emprunté en euros"),
      taux_annuel_pct: pct("Taux nominal annuel en %"),
      duree_mois: z.number().int().min(1).max(480).describe("Durée en mois"),
      assurance_mensuelle: eur("Assurance emprunteur mensuelle en euros").optional(),
      frais_dossier: eur("Frais de dossier et de garantie en euros").optional(),
      remboursement_anticipe_mensuel: eur("Montant supplémentaire remboursé chaque mois").optional(),
    }),
    run: (i) => simulateLoan(i),
  }),
  tool({
    name: "comparer_options",
    description:
      "Compare plusieurs choix financiers à partir de leurs flux de trésorerie annuels (année 0, 1, 2...) en calculant la valeur actuelle nette (VAN) et le taux de rendement interne (TRI). Négatif = sortie d'argent, positif = entrée. À utiliser pour tout arbitrage : acheter neuf ou d'occasion, LOA ou achat, investir ou rembourser, etc.",
    schema: z.object({
      taux_actualisation_pct: pct("Taux d'actualisation en % (coût d'opportunité, ex. rendement d'un placement sans risque)"),
      options: z
        .array(
          z.object({
            nom: z.string(),
            description: z.string().optional(),
            flux_annuels: z.array(z.number()).min(1).max(60),
          }),
        )
        .min(2)
        .max(8),
    }),
    run: (i) => compareOptions(i),
  }),
  tool({
    name: "strategie_dettes",
    description:
      "Compare les stratégies de remboursement de plusieurs dettes : avalanche (taux le plus élevé d'abord) et boule de neige (plus petit solde d'abord). Retourne durée, intérêts totaux et ordre de remboursement.",
    schema: z.object({
      dettes: z
        .array(
          z.object({
            nom: z.string(),
            solde: eur("Capital restant dû"),
            taux_annuel_pct: pct("Taux annuel en %"),
            mensualite_minimum: eur("Mensualité minimum"),
          }),
        )
        .min(1)
        .max(20),
      budget_mensuel_total: eur("Budget total consacré chaque mois au remboursement"),
    }),
    run: (i) => debtStrategy(i),
  }),
  tool({
    name: "analyse_budget",
    description:
      "Analyse un budget mensuel : répartition essentiel/envies/épargne/dettes, comparaison à la règle 50/30/20, taux d'épargne, taux d'endettement et couverture de l'épargne de précaution.",
    schema: z.object({
      revenus_nets_mensuels: z.number().positive().describe("Revenus nets mensuels du foyer"),
      depenses: z
        .array(
          z.object({
            categorie: z.string(),
            montant: eur("Montant mensuel"),
            type: z.enum(["essentiel", "envie", "epargne", "dette"]),
          }),
        )
        .min(1)
        .max(60),
      epargne_de_precaution_actuelle: eur("Épargne disponible immédiatement").optional(),
    }),
    run: (i) => analyzeBudget(i),
  }),
  tool({
    name: "acheter_ou_louer",
    description:
      "Compare le patrimoine net à un horizon donné entre acheter sa résidence principale à crédit et rester locataire en plaçant l'apport et les économies mensuelles.",
    schema: z.object({
      prix_bien: eur("Prix du bien"),
      apport: eur("Apport personnel"),
      frais_notaire_pct: pct("Frais de notaire en % du prix (≈ 7-8 dans l'ancien, 2-3 dans le neuf)"),
      taux_credit_pct: pct("Taux du crédit en %"),
      duree_credit_annees: z.number().int().min(1).max(30),
      assurance_mensuelle: eur("Assurance emprunteur mensuelle").optional(),
      taxe_fonciere_annuelle: eur("Taxe foncière annuelle"),
      charges_entretien_annuelles: eur("Charges de copropriété et entretien annuels"),
      loyer_mensuel_actuel: eur("Loyer charges comprises pour un bien équivalent"),
      hausse_loyer_annuelle_pct: pct("Hausse annuelle du loyer en %"),
      valorisation_bien_annuelle_pct: pct("Évolution annuelle du prix du bien en %"),
      rendement_placement_alternatif_pct: pct("Rendement annuel net du placement du locataire en %"),
      horizon_annees: z.number().int().min(1).max(40),
      frais_revente_pct: pct("Frais à la revente en % (agence, etc.)").optional(),
    }),
    run: (i) => rentVsBuy(i),
  }),
];

/** Définitions envoyées à l'API Claude. */
export function toolDefinitions(): Anthropic.Beta.BetaToolUnion[] {
  const custom: Anthropic.Beta.BetaTool[] = TOOLS.map((t) => {
    const { $schema: _ignored, ...schema } = z.toJSONSchema(t.schema) as Record<string, unknown>;
    return {
      name: t.name,
      description: t.description,
      input_schema: schema as Anthropic.Beta.BetaTool.InputSchema,
      // Les entrées sont diffusées au fil de l'eau ; on les valide nous-mêmes avec Zod.
      eager_input_streaming: true,
    };
  });
  return [
    ...custom,
    // Recherche web côté serveur Anthropic : taux actuels, plafonds réglementaires, barèmes fiscaux...
    { type: "web_search_20260318", name: "web_search", max_uses: 3, user_location: { type: "approximate", country: "FR" } },
  ];
}

/** Exécute un outil client après validation de son entrée. */
export async function executeTool(
  name: string,
  rawInput: unknown,
  ctx: ToolContext,
): Promise<{ content: string; isError: boolean }> {
  const t = TOOLS.find((x) => x.name === name);
  if (!t) return { content: `Outil inconnu : ${name}`, isError: true };
  const parsed = t.schema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      content: JSON.stringify({ INVALID_INPUT: z.prettifyError(parsed.error) }),
      isError: true,
    };
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const out = await (t.run as (i: any, c: ToolContext) => unknown)(parsed.data, ctx);
    return { content: JSON.stringify(out), isError: false };
  } catch (e) {
    return { content: `Erreur d'exécution : ${(e as Error).message}`, isError: true };
  }
}

export const TOOL_LABELS: Record<string, string> = {
  lire_profil_financier: "Lecture de votre profil",
  mettre_a_jour_profil_financier: "Mise à jour de votre profil",
  projection_epargne: "Projection d'épargne",
  simulation_pret: "Simulation de prêt",
  comparer_options: "Comparaison des options (VAN/TRI)",
  strategie_dettes: "Stratégie de remboursement",
  analyse_budget: "Analyse du budget",
  acheter_ou_louer: "Simulation achat vs location",
  web_search: "Recherche de données à jour",
};
