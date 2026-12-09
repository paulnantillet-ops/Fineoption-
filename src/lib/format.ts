const euro = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const eur = (n: number) => euro.format(n);

/** Espaces insécables avant : ; ! ? » et après «, comme en typographie française. */
export const fr = (text: string) =>
  text.replace(/\s+([:;!?»])/g, " $1").replace(/«\s+/g, "« ");

/** Ajoute un point final s'il manque. */
export const dot = (text: string) => (text && !/[.!?…]$/.test(text) ? `${text}.` : text);
