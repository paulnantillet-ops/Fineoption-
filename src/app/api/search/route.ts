import { APIError } from "@anthropic-ai/sdk";
import type { User } from "@supabase/supabase-js";
import { getUser } from "@/lib/auth";
import { ConfigError } from "@/lib/config";
import { failure, json } from "@/lib/http";
import { getUsage, recordSearch } from "@/lib/quota";
import { searchRequestSchema, type SearchEvent, type SearchRequest, type Usage } from "@/lib/schema";
import { runSearch, SearchError } from "@/lib/search";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Une recherche web complète prend souvent 20 à 60 secondes.
export const maxDuration = 120;

function errorCode(error: unknown): string {
  if (error instanceof SearchError) return error.code;
  if (error instanceof ConfigError) return "config";
  if (error instanceof APIError) {
    if (error.status === 429 || error.status === 503 || error.status === 529) return "busy";
    if (error.status === 401 || error.status === 403) return "config";
    if (/credit balance/i.test(error.message)) return "config";
  }
  if (error instanceof Error && /abort/i.test(error.name)) return "cancelled";
  return "upstream";
}

type Ready = { user: User; usage: Usage; input: SearchRequest };

/** Vérifie la configuration, la connexion, la demande et le quota avant de lancer la recherche. */
async function prepare(request: Request): Promise<Ready | Response> {
  if (!process.env.ANTHROPIC_API_KEY) throw new ConfigError("anthropic");
  const user = await getUser(request);
  if (!user) return json({ error: "auth" }, 401);
  const parsed = searchRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid" }, 400);
  const usage = await getUsage(user);
  if (usage.remaining <= 0) return json({ error: "quota", usage }, 402);
  return { user, usage, input: parsed.data };
}

export async function POST(request: Request) {
  let ready: Ready;
  try {
    const prepared = await prepare(request);
    if (prepared instanceof Response) return prepared;
    ready = prepared;
  } catch (error) {
    return failure(error);
  }
  const { user, usage, input } = ready;

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: SearchEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          // La personne a fermé la page : plus personne n'écoute.
        }
      };
      send({ type: "status", text: "Je cherche les prix du moment…" });
      try {
        const { result, webSearches } = await runSearch(input, (query) => send({ type: "search", query }), request.signal);
        await recordSearch(user.id, input, webSearches);
        const used = usage.used + 1;
        send({ type: "result", result, usage: { ...usage, used, remaining: Math.max(0, usage.limit - used) } });
      } catch (error) {
        if (!(error instanceof SearchError)) console.error("Recherche impossible", error);
        send({ type: "error", code: errorCode(error) });
      } finally {
        try {
          controller.close();
        } catch {
          // Déjà fermé.
        }
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
