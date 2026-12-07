import { getCurrentUser } from "@/lib/auth";
import { appUrl, stripe } from "@/lib/stripe";

// Portail client Stripe : changer d'offre, moyen de paiement, factures, résiliation.
export async function POST() {
  const user = await getCurrentUser();
  if (!user) return Response.redirect(new URL("/connexion", appUrl()), 303);
  if (!user.stripeCustomerId) return Response.redirect(new URL("/compte", appUrl()), 303);
  const session = await stripe().billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: `${appUrl()}/compte`,
  });
  return Response.redirect(session.url, 303);
}
