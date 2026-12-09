import { getUser } from "@/lib/auth";
import { finalizeCheckout, ownsCheckout } from "@/lib/billing";
import { failure, json } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Appelé quand le formulaire de carte a fini. L'état est toujours vérifié chez SumUp. */
export async function POST(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: "auth" }, 401);
    const body = (await request.json().catch(() => null)) as { checkoutId?: unknown } | null;
    const checkoutId = typeof body?.checkoutId === "string" ? body.checkoutId : "";
    if (!checkoutId || !(await ownsCheckout(user.id, checkoutId))) return json({ error: "not_found" }, 404);
    return json({ status: await finalizeCheckout(checkoutId) });
  } catch (error) {
    return failure(error);
  }
}
