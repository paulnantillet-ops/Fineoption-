import { describe, expect, it } from "vitest";
import type { FineOption, FineResult } from "./schema";
import { collectFoundPages, normalizeUrl, sanitizeResult, verifySources } from "./sources";

const blocks = [
  { type: "server_tool_use", name: "web_search", input: { query: "coffret thé Nantes" } },
  {
    type: "web_search_tool_result",
    content: [
      { type: "web_search_result", url: "https://www.exemple-the.fr/coffrets/", title: "Coffrets de thé" },
      { type: "web_search_result", url: "https://www.lidl.fr/c/promos#haut", title: "Promos Lidl" },
    ],
  },
  { type: "web_search_tool_result", content: { type: "web_search_tool_result_error", error_code: "unavailable" } },
  {
    type: "text",
    text: "…",
    citations: [{ type: "web_search_result_location", url: "https://salon.example/horaires", title: "Horaires" }],
  },
];

const option = (overrides: Partial<FineOption> = {}): FineOption => ({
  nom: "Coffret thé",
  detail: "Trois thés",
  prix: 34.6,
  prixVerifie: true,
  pourquoi: "Local",
  enseigne: "Salon de thé",
  lieu: "Salon de thé du centre",
  adresse: "3 rue Exemple, 44000 Nantes",
  ville: "Nantes",
  proche: true,
  enLigne: false,
  sources: [{ titre: "Coffrets", url: "https://www.exemple-the.fr/coffrets" }],
  ...overrides,
});

describe("normalizeUrl", () => {
  it("retire l'ancre et la barre finale, garde la racine", () => {
    expect(normalizeUrl("https://www.lidl.fr/c/promos/#haut")).toBe("https://www.lidl.fr/c/promos");
    expect(normalizeUrl("https://lidl.fr")).toBe("https://lidl.fr/");
  });
  it("refuse ce qui n'est pas une adresse web", () => {
    expect(normalizeUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeUrl("pas une adresse")).toBeNull();
  });
});

describe("collectFoundPages", () => {
  it("garde les résultats de recherche et les citations, ignore les erreurs", () => {
    const pages = collectFoundPages(blocks);
    expect([...pages.keys()]).toEqual([
      "https://www.exemple-the.fr/coffrets",
      "https://www.lidl.fr/c/promos",
      "https://salon.example/horaires",
    ]);
  });
});

describe("verifySources", () => {
  const found = collectFoundPages(blocks);
  it("garde une source vraiment trouvée", () => {
    expect(verifySources([{ titre: "A", url: "https://www.exemple-the.fr/coffrets/" }], found)).toEqual([
      { titre: "A", url: "https://www.exemple-the.fr/coffrets" },
    ]);
  });
  it("remplace une adresse inventée sur un site vu par la page vue", () => {
    expect(verifySources([{ titre: "Inventé", url: "https://lidl.fr/page-inventee" }], found)).toEqual([
      { titre: "Promos Lidl", url: "https://www.lidl.fr/c/promos" },
    ]);
  });
  it("supprime une source d'un site jamais vu, et les doublons", () => {
    const out = verifySources(
      [
        { titre: "Faux", url: "https://site-invente.fr/prix" },
        { titre: "A", url: "https://www.exemple-the.fr/coffrets" },
        { titre: "B", url: "https://www.exemple-the.fr/coffrets/" },
      ],
      found,
    );
    expect(out).toHaveLength(1);
  });
});

describe("sanitizeResult", () => {
  const found = collectFoundPages(blocks);
  const base: FineResult = {
    verdict: "Prends le coffret.",
    horsPerimetre: false,
    options: [option(), option({ sources: [{ titre: "Faux", url: "https://invente.fr" }] }), option({ enLigne: true })],
    astuces: ["A", "", "B"],
    alertes: [],
  };

  it("arrondit le prix et garde l'adresse quand la source est vérifiée", () => {
    const [first] = sanitizeResult(base, found).options;
    expect(first.prix).toBe(35);
    expect(first.prixVerifie).toBe(true);
    expect(first.adresse).toBe("3 rue Exemple, 44000 Nantes");
  });

  it("sans source vérifiée : prix estimé et pas d'adresse", () => {
    const second = sanitizeResult(base, found).options[1];
    expect(second.sources).toEqual([]);
    expect(second.prixVerifie).toBe(false);
    expect(second.adresse).toBe("");
  });

  it("en ligne : ni lieu, ni adresse, ni itinéraire", () => {
    const third = sanitizeResult(base, found).options[2];
    expect(third.lieu).toBe("");
    expect(third.adresse).toBe("");
    expect(third.proche).toBe(false);
  });

  it("hors périmètre : aucune option", () => {
    expect(sanitizeResult({ ...base, horsPerimetre: true }, found).options).toEqual([]);
  });

  it("garde 3 options au plus et enlève les astuces vides", () => {
    const many = sanitizeResult({ ...base, options: [option(), option(), option(), option()] }, found);
    expect(many.options).toHaveLength(3);
    expect(many.astuces).toEqual(["A", "B"]);
  });
});
