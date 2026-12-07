import Anthropic from "@anthropic-ai/sdk";
import { db } from "@/lib/db";
import { SYSTEM_PROMPT } from "./prompt";
import { executeTool, toolDefinitions, TOOL_LABELS } from "./tools";

export const MODEL = "claude-opus-5-5";
const MAX_ITERATIONS = 12;

type Effort = "low" | "medium" | "high" | "xhigh" | "max";

let _client: Anthropic | null = null;
const anthropic = () => (_client ??= new Anthropic());

export type AgentEvent =
  | { type: "text"; text: string }
  | { type: "tool"; name: string; label: string }
  | { type: "notice"; text: string }
  | { type: "done" }
  | { type: "error"; text: string };

/** Charge l'historique complet (y compris appels d'outils) d'une conversation. */
export async function loadHistory(conversationId: string): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const rows = await db.message.findMany({ where: { conversationId }, orderBy: { createdAt: "asc" } });
  return rows.map((r) => ({ role: r.role as "user" | "assistant", content: JSON.parse(r.content) }));
}

async function persist(conversationId: string, ...msgs: Anthropic.Beta.BetaMessageParam[]) {
  // createdAt strictement croissant pour conserver l'ordre
  const base = Date.now();
  await db.$transaction([
    ...msgs.map((m, i) =>
      db.message.create({
        data: { conversationId, role: m.role, content: JSON.stringify(m.content), createdAt: new Date(base + i) },
      }),
    ),
    db.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } }),
  ]);
}

/**
 * Boucle agentique : envoie la conversation à Claude, exécute les outils
 * demandés, renvoie les résultats, jusqu'à la réponse finale.
 * Les deltas de texte sont émis au fil de l'eau.
 */
export async function* runAgent(opts: {
  userId: string;
  conversationId: string;
  userMessage: string;
}): AsyncGenerator<AgentEvent> {
  const { userId, conversationId } = opts;
  const messages = await loadHistory(conversationId);
  const userTurn: Anthropic.Beta.BetaMessageParam = { role: "user", content: [{ type: "text", text: opts.userMessage }] };
  messages.push(userTurn);
  await persist(conversationId, userTurn);

  const effort = (process.env.AGENT_EFFORT as Effort) || "high";
  const tools = toolDefinitions();
  let jsonRetries = 0;

  for (let iteration = 0; iteration < MAX_ITERATIONS; iteration++) {
    const stream = anthropic().beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      system: [{ type: "text", text: SYSTEM_PROMPT }],
      tools,
      messages,
      output_config: { effort },
      cache_control: { type: "ephemeral" }, // met automatiquement en cache le préfixe de la conversation
      // En cas de refus par un classifieur de sécurité, l'API relance automatiquement sur un modèle de repli.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });

    let final: Anthropic.Beta.BetaMessage;
    try {
      for await (const event of stream) {
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
          yield { type: "text", text: event.delta.text };
        } else if (event.type === "content_block_start") {
          const b = event.content_block;
          if (b.type === "tool_use" || b.type === "server_tool_use") {
            yield { type: "tool", name: b.name, label: TOOL_LABELS[b.name] ?? b.name };
          }
        }
      }
      final = await stream.finalMessage();
      jsonRetries = 0;
    } catch (err) {
      // Les erreurs d'API sont remontées ; une entrée d'outil illisible ou une
      // connexion coupée en cours de flux est retentée (au plus 2 fois).
      if (err instanceof Anthropic.APIError || err instanceof Anthropic.CredentialsError || jsonRetries++ >= 2) throw err;
      yield { type: "notice", text: "Reprise de la réponse après une interruption…" };
      continue;
    }

    const assistantTurn: Anthropic.Beta.BetaMessageParam = { role: "assistant", content: final.content };

    if (final.stop_reason === "pause_turn") {
      messages.push(assistantTurn);
      await persist(conversationId, assistantTurn);
      continue;
    }

    const toolUses = final.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");

    if (final.stop_reason === "refusal") {
      messages.push(assistantTurn);
      await persist(conversationId, assistantTurn);
      yield { type: "notice", text: "L'agent ne peut pas répondre à cette demande. Reformulez votre question." };
      yield { type: "done" };
      return;
    }

    if (final.stop_reason === "max_tokens" && toolUses.length > 0) {
      // Entrée d'outil tronquée : on ne l'exécute pas.
      yield { type: "error", text: "Réponse trop longue, interrompue. Essayez une question plus ciblée." };
      return;
    }

    if (toolUses.length === 0) {
      messages.push(assistantTurn);
      await persist(conversationId, assistantTurn);
      if (final.stop_reason === "max_tokens") yield { type: "notice", text: "(réponse tronquée)" };
      yield { type: "done" };
      return;
    }

    // Exécution des outils (en parallèle) puis renvoi de TOUS les résultats dans un seul message.
    const results = await Promise.all(
      toolUses.map(async (tu): Promise<Anthropic.Beta.BetaToolResultBlockParam> => {
        const r = await executeTool(tu.name, tu.input, { userId });
        return { type: "tool_result", tool_use_id: tu.id, content: r.content, is_error: r.isError || undefined };
      }),
    );
    const toolTurn: Anthropic.Beta.BetaMessageParam = { role: "user", content: results };
    messages.push(assistantTurn, toolTurn);
    await persist(conversationId, assistantTurn, toolTurn);
    yield { type: "text", text: "\n\n" };
  }

  yield { type: "notice", text: "Analyse interrompue (trop d'étapes). Demandez à l'agent de continuer." };
  yield { type: "done" };
}

/** Extrait le texte affichable d'un message stocké. */
export function displayText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((b): b is { type: "text"; text: string } => b && b.type === "text")
    .map((b) => b.text)
    .join("");
}
