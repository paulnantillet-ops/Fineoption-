import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { displayText } from "@/lib/agent/run";

async function owned(id: string) {
  const user = await getCurrentUser();
  if (!user) return null;
  return db.conversation.findFirst({ where: { id, userId: user.id } });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const conv = await owned((await params).id);
  if (!conv) return Response.json({ error: "Introuvable" }, { status: 404 });
  const rows = await db.message.findMany({ where: { conversationId: conv.id }, orderBy: { createdAt: "asc" } });
  // On fusionne les étapes intermédiaires (outils) en messages lisibles.
  const messages: { role: "user" | "assistant"; text: string }[] = [];
  for (const r of rows) {
    const text = displayText(JSON.parse(r.content));
    if (!text) continue; // résultats d'outils
    const last = messages[messages.length - 1];
    if (r.role === "assistant" && last?.role === "assistant") last.text += "\n\n" + text;
    else messages.push({ role: r.role as "user" | "assistant", text });
  }
  return Response.json({ id: conv.id, title: conv.title, messages });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const conv = await owned((await params).id);
  if (!conv) return Response.json({ error: "Introuvable" }, { status: 404 });
  await db.conversation.delete({ where: { id: conv.id } });
  return Response.json({ ok: true });
}
