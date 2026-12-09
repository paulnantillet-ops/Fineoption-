import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { finalizeCheckout } from "@/lib/billing";

// Appelé par la page de paiement une fois le widget terminé. L'état est
// toujours vérifié auprès de SumUp : on ne fait pas confiance au navigateur.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Non connecté" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const checkoutId = typeof body?.checkoutId === "string" ? body.checkoutId : "";
  const payment = await db.payment.findUnique({ where: { checkoutId } });
  if (!payment || payment.userId !== user.id) return Response.json({ error: "Paiement introuvable." }, { status: 404 });
  try {
    return Response.json({ status: await finalizeCheckout(checkoutId) });
  } catch (e) {
    console.error("SumUp : vérification du paiement impossible", e);
    return Response.json({ status: "PENDING" });
  }
}
