import type { FineOption, FineResult, FineSource } from "./schema";

/** Une page vraiment vue pendant les recherches web de l'IA. */
export type FoundPage = { url: string; title: string };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null;

/** Met une adresse web sous une forme comparable, ou renvoie null si ce n'est pas une adresse http(s). */
export function normalizeUrl(raw: string): string | null {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.hash = "";
    let out = url.toString();
    if (url.pathname !== "/" && out.endsWith("/")) out = out.slice(0, -1);
    return out;
  } catch {
    return null;
  }
}

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

export function clip(value: unknown, max: number) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/**
 * Récupère toutes les pages que la recherche web a vraiment renvoyées
 * (résultats de recherche et citations), pour vérifier les sources de l'IA.
 */
export function collectFoundPages(blocks: unknown[]): Map<string, FoundPage> {
  const pages = new Map<string, FoundPage>();
  const add = (url: unknown, title: unknown) => {
    if (typeof url !== "string") return;
    const normalized = normalizeUrl(url);
    if (!normalized || pages.has(normalized)) return;
    pages.set(normalized, { url: normalized, title: typeof title === "string" ? title : "" });
  };
  for (const block of blocks) {
    if (!isObj(block)) continue;
    if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const item of block.content) if (isObj(item)) add(item.url, item.title);
    }
    if (block.type === "text" && Array.isArray(block.citations)) {
      for (const citation of block.citations) if (isObj(citation)) add(citation.url, citation.title);
    }
  }
  return pages;
}

/**
 * Ne garde que les sources que la recherche web a vraiment trouvées.
 * Si l'IA a abîmé l'adresse d'une page d'un site vu, on la remplace par la page vue de ce site.
 */
export function verifySources(sources: FineSource[], found: Map<string, FoundPage>): FineSource[] {
  const byHost = new Map<string, FoundPage>();
  for (const page of found.values()) {
    const key = host(page.url);
    if (!byHost.has(key)) byHost.set(key, page);
  }
  const out: FineSource[] = [];
  for (const source of sources) {
    const normalized = normalizeUrl(String(source.url ?? ""));
    if (!normalized) continue;
    const exact = found.get(normalized);
    const page = exact ?? byHost.get(host(normalized));
    if (!page || out.some((s) => s.url === page.url)) continue;
    const title = exact ? source.titre || page.title : page.title || source.titre;
    out.push({ titre: clip(title || host(page.url), 120), url: page.url });
    if (out.length === 3) break;
  }
  return out;
}

function cleanOption(option: FineOption, found: Map<string, FoundPage>): FineOption {
  const sources = verifySources(option.sources ?? [], found);
  const enLigne = option.enLigne === true;
  const prix = Number.isFinite(option.prix) ? Math.max(0, Math.round(option.prix)) : 0;
  return {
    nom: clip(option.nom, 60),
    detail: clip(option.detail, 240),
    prix,
    // Un prix n'est « vérifié » que s'il s'appuie sur au moins une page vraiment trouvée.
    prixVerifie: option.prixVerifie === true && sources.length > 0,
    pourquoi: clip(option.pourquoi, 240),
    enseigne: clip(option.enseigne, 80),
    lieu: enLigne ? "" : clip(option.lieu, 100),
    // Une adresse n'est affichée que si elle vient d'une page vraiment trouvée.
    adresse: enLigne || sources.length === 0 ? "" : clip(option.adresse, 160),
    ville: clip(option.ville, 80),
    proche: option.proche === true && !enLigne,
    enLigne,
    sources,
  };
}

/** Nettoie le résultat de l'IA avant de l'envoyer au site. */
export function sanitizeResult(raw: FineResult, found: Map<string, FoundPage>): FineResult {
  const horsPerimetre = raw.horsPerimetre === true;
  return {
    verdict: clip(raw.verdict, 260),
    horsPerimetre,
    options: horsPerimetre ? [] : raw.options.slice(0, 3).map((o) => cleanOption(o, found)),
    astuces: raw.astuces.map((a) => clip(a, 220)).filter(Boolean).slice(0, 4),
    alertes: raw.alertes.map((a) => clip(a, 240)).filter(Boolean).slice(0, 2),
  };
}
