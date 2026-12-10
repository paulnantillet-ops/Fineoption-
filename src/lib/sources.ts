import { somme } from "./format";
import {
  RESERVATION_TYPES,
  type FineLigne,
  type FineOption,
  type FineReservation,
  type FineResult,
  type FineSource,
} from "./schema";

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

const money = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? Math.round(Math.max(0, value) * 100) / 100 : 0;

const whole = (value: unknown, min: number, max: number, fallback: number) => {
  const n = typeof value === "number" && Number.isFinite(value) ? Math.round(value) : fallback;
  return n < min ? fallback : Math.min(max, n);
};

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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Une date « AAAA-MM-JJ » valide et pas avant `notBefore`, sinon chaîne vide. */
export function isoDate(value: unknown, notBefore: number): string {
  const text = String(value ?? "").trim();
  if (!ISO_DATE.test(text)) return "";
  const time = Date.parse(`${text}T00:00:00Z`);
  if (!Number.isFinite(time) || time < notBefore) return "";
  // Refuse les dates qui n'existent pas, comme le 30 février.
  return new Date(time).toISOString().slice(0, 10) === text ? text : "";
}

/** Les lignes du détail : un prix n'est vérifié que si l'option a au moins une source vraiment trouvée. */
export function cleanLignes(lignes: FineLigne[], hasSources: boolean): FineLigne[] {
  return lignes
    .slice(0, 30)
    .map((l) => ({
      article: clip(l.article, 90),
      precision: clip(l.precision, 160),
      quantite: clip(l.quantite, 30),
      prix: money(l.prix),
      verifie: hasSources && l.verifie === true,
    }))
    .filter((l) => l.article);
}

/** Garde seulement les réservations avec des dates valides, aujourd'hui ou plus tard. */
export function cleanReservations(list: FineReservation[], now = Date.now()): FineReservation[] {
  const yesterday = now - 86_400_000;
  const out: FineReservation[] = [];
  for (const r of list.slice(0, 6)) {
    if (!RESERVATION_TYPES.includes(r.type)) continue;
    const dateDebut = isoDate(r.dateDebut, yesterday);
    if (!dateDebut) continue;
    const dateFin = isoDate(r.dateFin, Date.parse(`${dateDebut}T00:00:00Z`));
    if (r.type === "hotel" && (!dateFin || dateFin === dateDebut)) continue;
    const reservation: FineReservation = {
      type: r.type,
      nom: clip(r.nom, 80),
      depart: clip(r.depart, 80),
      arrivee: clip(r.arrivee, 80),
      dateDebut,
      dateFin,
      personnes: whole(r.personnes, 1, 9, 1),
      chambres: r.type === "hotel" ? whole(r.chambres, 1, 5, 1) : 0,
    };
    const complete =
      r.type === "vol" || r.type === "train"
        ? Boolean(reservation.depart && reservation.arrivee)
        : Boolean(reservation.arrivee || reservation.nom);
    if (!complete) continue;
    out.push(reservation);
    if (out.length === 3) break;
  }
  return out;
}

function cleanOption(option: FineOption, found: Map<string, FoundPage>, now: number): FineOption {
  const sources = verifySources(option.sources ?? [], found);
  const enLigne = option.enLigne === true;
  const lignes = cleanLignes(option.lignes ?? [], sources.length > 0);
  // Quand il y a un détail, le prix affiché est toujours la somme exacte des lignes.
  const prix = lignes.length ? somme(lignes.map((l) => l.prix)) : money(option.prix);
  const prixVerifie =
    sources.length > 0 && (lignes.length ? lignes.every((l) => l.verifie) : option.prixVerifie === true);
  return {
    nom: clip(option.nom, 60),
    detail: clip(option.detail, 240),
    prix,
    // Un prix n'est « vérifié » que s'il s'appuie sur au moins une page vraiment trouvée.
    prixVerifie,
    pourquoi: clip(option.pourquoi, 240),
    enseigne: clip(option.enseigne, 80),
    lieu: enLigne ? "" : clip(option.lieu, 100),
    // Une adresse n'est affichée que si elle vient d'une page vraiment trouvée.
    adresse: enLigne || sources.length === 0 ? "" : clip(option.adresse, 160),
    ville: clip(option.ville, 80),
    proche: option.proche === true && !enLigne,
    enLigne,
    quand: clip(option.quand, 140),
    lignes,
    reservations: cleanReservations(option.reservations ?? [], now),
    sources,
  };
}

/** Nettoie le résultat de l'IA avant de l'envoyer au site. */
export function sanitizeResult(raw: FineResult, found: Map<string, FoundPage>, now = Date.now()): FineResult {
  const horsPerimetre = raw.horsPerimetre === true;
  return {
    verdict: clip(raw.verdict, 260),
    horsPerimetre,
    options: horsPerimetre ? [] : raw.options.slice(0, 3).map((o) => cleanOption(o, found, now)),
    astuces: raw.astuces.map((a) => clip(a, 220)).filter(Boolean).slice(0, 4),
    alertes: raw.alertes.map((a) => clip(a, 240)).filter(Boolean).slice(0, 3),
  };
}
