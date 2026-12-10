const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const euroCents = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 290 € pour un nombre rond, 1,15 € quand il y a des centimes. */
export const eur = (n: number) => (Number.isInteger(n) ? euro.format(n) : euroCents.format(n));

/**
 * Espaces insécables avant : ; ! ? » et après «, comme en typographie française,
 * et entre un nombre et « € » ou « % » pour qu'ils restent sur la même ligne.
 */
export const fr = (text: string) =>
  text
    .replace(/\s+([:;!?»])/g, "\u00a0$1")
    .replace(/«\s+/g, "«\u00a0")
    .replace(/(\d) (€|%)/g, "$1\u00a0$2");

/** Ajoute un point final s'il manque. */
export const dot = (text: string) => (text && !/[.!?…]$/.test(text) ? `${text}.` : text);

const day = (iso: string) => new Date(`${iso}T12:00:00Z`);

/** « mar. 9 mars » à partir de « 2027-03-09 ». */
export const dateCourte = (iso: string) =>
  day(iso).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** « mardi 9 mars 2027 » à partir de « 2027-03-09 ». */
export const dateLongue = (iso: string) =>
  day(iso).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** Nombre de nuits entre deux dates « AAAA-MM-JJ ». */
export const nuits = (debut: string, fin: string) =>
  Math.max(0, Math.round((day(fin).getTime() - day(debut).getTime()) / 86_400_000));

/** Somme des lignes, au centime près. */
export const somme = (prix: number[]) => Math.round(prix.reduce((total, p) => total + p, 0) * 100) / 100;
