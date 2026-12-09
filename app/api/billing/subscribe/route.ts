import { getCurrentUser } from "@/lib/auth";
import { startSubscriptionCheckout } from "@/lib/billing";
import { getPlan } from "@/lib/plans";

// Démarre un abonnement : renvoie l'id du paiement SumUp à afficher dans le widget.
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Non connecté" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const plan = getPlan(body?.plan);
  if (!plan) return Response.json({ error: "Offre inconnue." }, { status: 400 });
  if (user.subscriptionStatus === "active") {
    return Response.json({ error: "Vous êtes déjà abonné. Changez d'offre depuis votre compte." }, { status: 409 });
  }
  try {
    return Response.json({ checkoutId: await startSubscriptionCheckout(user, plan) });
  } catch (e) {
    console.error("SumUp : création du paiement impossible", e);
    return Response.json({ error: "Le paiement est momentanément indisponible. Réessayez plus tard." }, { status: 502 });
  }
}
