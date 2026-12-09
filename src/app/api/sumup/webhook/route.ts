import { finalizeCheckout } from "@/lib/billing";
import { json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * SumUp prévient ici quand un paiement change d'état ({ event_type, id }).
 * On ne croit pas le message sur parole : finalizeCheckout relit le paiement chez SumUp.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  if (typeof body?.id === "string") {
    await finalizeCheckout(body.id).catch((error) => console.error("Webhook SumUp", error));
  }
  return json({ received: true });
}
