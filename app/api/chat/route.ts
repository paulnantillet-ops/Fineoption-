import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { getCurrentUser, hasActiveSubscription } from "@/lib/auth";
import { db } from "@/lib/db";
import { getUsage, incrementUsage, quotaFor, refundUsage } from "@/lib/usage";
import { runAgent, type AgentEvent } from "@/lib/agent/run";

export const runtime = "nodejs";
export const maxDuration = 300;

const Body = z.object({
  conversationId: z.string().optional(),
  message: z.string().trim().min(1).max(8000),
});

// Une seule réponse en cours par conversation (évite d'entrelacer deux historiques).
const inFlight = new Set<string>();

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Non connecté" }, { status: 401 });
  if (!hasActiveSubscription(user)) {
    return Response.json({ error: "Un abonnement actif est nécessaire pour utiliser l'agent." }, { status: 402 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Message invalide." }, { status: 400 });

  const quota = quotaFor(user.plan);
  if ((await getUsage(user.id)) >= quota) {
    return Response.json({ error: `Quota mensuel atteint (${quota} questions). Passez à l'offre supérieure ou attendez le mois prochain.` }, { status: 429 });
  }

  let conversation = parsed.data.conversationId
    ? await db.conversation.findFirst({ where: { id: parsed.data.conversationId, userId: user.id } })
    : null;
  if (parsed.data.conversationId && !conversation) return Response.json({ error: "Conversation introuvable." }, { status: 404 });
  if (!conversation) {
    const t = parsed.data.message.replace(/\s+/g, " ");
    conversation = await db.conversation.create({
      data: { userId: user.id, title: t.length > 60 ? t.slice(0, 57) + "…" : t },
    });
  }
  if (inFlight.has(conversation.id)) {
    return Response.json({ error: "Une réponse est déjà en cours dans cette conversation." }, { status: 409 });
  }
  inFlight.add(conversation.id);
  await incrementUsage(user.id);

  const conversationId = conversation.id;
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: AgentEvent | { type: "conversation"; id: string; title: string }) =>
        controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      send({ type: "conversation", id: conversationId, title: conversation.title });
      try {
        for await (const event of runAgent({ userId: user.id, conversationId, userMessage: parsed.data.message })) {
          send(event);
        }
      } catch (err) {
        console.error("Erreur agent", err);
        let text = "Une erreur est survenue. Réessayez dans un instant.";
        if (err instanceof Anthropic.RateLimitError) text = "Le service est très sollicité. Réessayez dans une minute.";
        else if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.CredentialsError)
          text = "Service IA non configuré (clé API Anthropic manquante ou invalide).";
        else if (err instanceof Anthropic.APIConnectionError) text = "Impossible de joindre le service IA.";
        send({ type: "error", text });
        await refundUsage(user.id).catch(() => {});
      } finally {
        inFlight.delete(conversationId);
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache, no-transform" },
  });
}
