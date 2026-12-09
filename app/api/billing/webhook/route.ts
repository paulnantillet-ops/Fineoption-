import { finalizeCheckout } from "@/lib/billing";

export const runtime = "nodejs";

// SumUp envoie { event_type, id } quand l'état d'un paiement change.
// Le contenu n'est pas utilisé tel quel : finalizeCheckout relit le paiement chez SumUp.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const id = typeof body?.id === "string" ? body.id : null;
  if (id) {
    await finalizeCheckout(id).catch((e) => console.error("Webhook SumUp", e));
  }
  return new Response(null, { status: 200 });
}
