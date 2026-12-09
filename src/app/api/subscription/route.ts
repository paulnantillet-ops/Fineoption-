import { getUser } from "@/lib/auth";
import { getSubscription, setCancelAtPeriodEnd } from "@/lib/billing";
import { failure, json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Détails de l'abonnement : statut, prochaine date, carte, derniers paiements. */
export async function GET(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: "auth" }, 401);
    return json({ subscription: await getSubscription(user) });
  } catch (error) {
    return failure(error);
  }
}

/** { action: "cancel" } résilie en fin de mois payé ; { action: "resume" } annule la résiliation. */
export async function POST(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: "auth" }, 401);
    const body = (await request.json().catch(() => null)) as { action?: unknown } | null;
    if (body?.action !== "cancel" && body?.action !== "resume") return json({ error: "action" }, 400);
    if (!(await setCancelAtPeriodEnd(user, body.action === "cancel"))) return json({ error: "no_subscription" }, 409);
    return json({ subscription: await getSubscription(user) });
  } catch (error) {
    return failure(error);
  }
}
