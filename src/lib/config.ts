import { FREE_LIMIT, PLUS_LIMIT } from "./limits";

const int = (name: string, fallback: number) => {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** Réglages lus dans les variables d'environnement, avec des valeurs par défaut prudentes. */
export const config = {
  get model() {
    return process.env.ANTHROPIC_MODEL?.trim() || "claude-haiku-5-5";
  },
  /** Recherches web maximum par demande : c'est ce qui coûte le plus cher. */
  get maxWebSearches() {
    return Math.min(10, Math.max(1, int("WEB_SEARCH_MAX_USES", 4)));
  },
  get freeLimit() {
    return FREE_LIMIT;
  },
  get plusLimit() {
    return PLUS_LIMIT;
  },
  get siteUrl() {
    return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
  },
};

export class ConfigError extends Error {
  constructor(public service: "anthropic" | "supabase" | "stripe") {
    super(`Configuration manquante : ${service}`);
  }
}
