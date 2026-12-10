import Anthropic, { APIError } from "@anthropic-ai/sdk";
import type { ContentBlockParam, MessageParam } from "@anthropic-ai/sdk/resources/messages";
import { config, ConfigError } from "./config";
import { RESULT_TOOL_NAME, resultTool, systemPrompt, todayParis, userMessage } from "./prompt";
import { resultSchema, type FineResult, type SearchRequest } from "./schema";
import { collectFoundPages, sanitizeResult } from "./sources";

export class SearchError extends Error {
  constructor(public code: "refused" | "no_result") {
    super(code);
  }
}

export type SearchOutcome = { result: FineResult; webSearches: number };

/**
 * Lance une recherche Fineoption : l'IA cherche sur le web les prix du moment et les vrais lieux,
 * puis renvoie 3 options au format de l'outil donner_resultat.
 * `onQuery` est appelé à chaque recherche web, pour montrer la progression à la personne.
 */
export async function runSearch(
  request: SearchRequest,
  onQuery: (query: string) => void,
  signal?: AbortSignal,
): Promise<SearchOutcome> {
  if (!process.env.ANTHROPIC_API_KEY) throw new ConfigError("anthropic");
  const client = new Anthropic();
  try {
    return await attempt(client, request, onQuery, false, signal);
  } catch (error) {
    // Certains modèles n'acceptent pas le filtrage dynamique : on relance en recherche directe.
    if (error instanceof APIError && error.status === 400 && /allowed_callers|programmatic|dynamic filtering/i.test(error.message)) {
      return attempt(client, request, onQuery, true, signal);
    }
    throw error;
  }
}

async function attempt(
  client: Anthropic,
  request: SearchRequest,
  onQuery: (query: string) => void,
  direct: boolean,
  signal?: AbortSignal,
): Promise<SearchOutcome> {
  const webSearch = {
    type: "web_search_20260318" as const,
    name: "web_search" as const,
    max_uses: config.maxWebSearches,
    user_location: {
      type: "approximate" as const,
      country: "FR",
      timezone: "Europe/Paris",
      ...(request.ville ? { city: request.ville } : {}),
    },
    ...(direct ? { allowed_callers: ["direct" as const] } : {}),
  };

  const messages: MessageParam[] = [{ role: "user", content: userMessage(request) }];
  const seen: unknown[] = [];
  let webSearches = 0;

  for (let round = 0; round < 4; round++) {
    const stream = client.messages.stream(
      {
        model: config.model,
        // Une liste de courses détaillée sur 3 magasins peut être longue.
        max_tokens: 8000,
        system: systemPrompt(todayParis()),
        messages,
        tools: [webSearch, resultTool],
      },
      { signal },
    );
    stream.on("contentBlock", (block) => {
      if (block.type === "server_tool_use" && block.name === "web_search") {
        const query = (block.input as { query?: unknown } | null)?.query;
        if (typeof query === "string" && query.trim()) onQuery(query.trim().slice(0, 140));
      }
    });

    const message = await stream.finalMessage();
    seen.push(...message.content);
    webSearches += message.usage.server_tool_use?.web_search_requests ?? 0;

    const call = message.content.find((block) => block.type === "tool_use" && block.name === RESULT_TOOL_NAME);
    if (call && call.type === "tool_use") {
      const parsed = resultSchema.safeParse(call.input);
      if (!parsed.success) throw new SearchError("no_result");
      const result = sanitizeResult(parsed.data, collectFoundPages(seen));
      if (!result.horsPerimetre && result.options.length === 0) throw new SearchError("no_result");
      return { result, webSearches };
    }
    if (message.stop_reason === "refusal") throw new SearchError("refused");

    // Recherche longue mise en pause par l'API, ou réponse sans résultat : on continue la conversation.
    messages.push({ role: "assistant", content: message.content as unknown as ContentBlockParam[] });
    if (message.stop_reason !== "pause_turn") {
      messages.push({ role: "user", content: `Appelle maintenant l'outil ${RESULT_TOOL_NAME} avec ton résultat.` });
    }
  }
  throw new SearchError("no_result");
}
