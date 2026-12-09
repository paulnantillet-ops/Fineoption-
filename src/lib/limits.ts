const read = (value: string | undefined, fallback: number) => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/**
 * Recherches incluses chaque mois. Ces nombres ne sont pas secrets :
 * ils servent à la fois au serveur (quota) et aux textes du site (tarifs).
 */
export const FREE_LIMIT = read(process.env.NEXT_PUBLIC_FREE_MONTHLY_LIMIT, 3);
export const PLUS_LIMIT = read(process.env.NEXT_PUBLIC_PLUS_MONTHLY_LIMIT, 60);
