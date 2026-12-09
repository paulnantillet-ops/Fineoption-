import { ConfigError } from "./config";

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Transforme une erreur inattendue en réponse propre, sans dévoiler de détail interne. */
export function failure(error: unknown) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    return json({ error: "config", service: error.service }, 503);
  }
  console.error(error);
  return json({ error: "server" }, 500);
}
