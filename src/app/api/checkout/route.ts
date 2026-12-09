import { getUser } from "@/lib/auth";
import { startCheckout } from "@/lib/billing";
import { failure, json } from "@/lib/http";
import { getProfile } from "@/lib/quota";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Prépare le paiement SumUp de l'abonnement Fineoption+ (formulaire de carte affiché sur le site). */
export async function POST(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: "auth" }, 401);
    const body = (await request.json().catch(() => null)) as { cgv?: unknown } | null;
    if (body?.cgv !== true) return json({ error: "cgv" }, 400);
    const profile = await getProfile(user);
    // Un abonné dont le paiement a été refusé (past_due) peut payer avec une autre carte.
    if (profile.subscription_status === "active") return json({ error: "already" }, 409);
    return json({ checkoutId: await startCheckout(user) });
  } catch (error) {
    return failure(error);
  }
}
