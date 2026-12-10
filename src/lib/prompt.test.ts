import { describe, expect, it } from "vitest";
import { resultTool, systemPrompt, userMessage } from "./prompt";
import { ligneSchema, optionSchema, reservationSchema, resultSchema, searchRequestSchema } from "./schema";

describe("outil donner_resultat", () => {
  it("demande exactement les champs que le serveur vérifie", () => {
    const schema = resultTool.input_schema;
    expect([...schema.required].sort()).toEqual(Object.keys(resultSchema.shape).sort());
    const item = schema.properties.options.items;
    expect([...item.required].sort()).toEqual(Object.keys(optionSchema.shape).sort());
    expect([...item.properties.lignes.items.required].sort()).toEqual(Object.keys(ligneSchema.shape).sort());
    expect([...item.properties.reservations.items.required].sort()).toEqual(
      Object.keys(reservationSchema.shape).sort(),
    );
  });

  it("respecte les règles du mode strict", () => {
    const text = JSON.stringify(resultTool.input_schema);
    for (const forbidden of ["minimum", "maximum", "minLength", "maxLength", "maxItems", "oneOf"]) {
      expect(text).not.toContain(`"${forbidden}"`);
    }
    expect(resultTool.input_schema.additionalProperties).toBe(false);
  });
});

describe("messages envoyés à l'IA", () => {
  it("contient la demande, le budget et la ville", () => {
    const request = searchRequestSchema.parse({ besoin: "  Un cadeau  ", budget: "50", ville: "Nantes" });
    expect(userMessage(request)).toBe("Demande : Un cadeau\nBudget : 50 €\nVille : Nantes\nDates : non précisées");
    expect(systemPrompt("mercredi 9 décembre 2026")).toContain("mercredi 9 décembre 2026");
  });

  it("refuse une demande vide ou un budget négatif", () => {
    expect(searchRequestSchema.safeParse({ besoin: "a", budget: 50 }).success).toBe(false);
    expect(searchRequestSchema.safeParse({ besoin: "Un cadeau", budget: -5 }).success).toBe(false);
    expect(searchRequestSchema.parse({ besoin: "Un cadeau", budget: 50 }).ville).toBe("");
  });
});
