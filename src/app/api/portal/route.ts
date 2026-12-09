import { getUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { failure, json } from "@/lib/http";
import { getProfile } from "@/lib/quota";
import { getStripe } from "@/lib/stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Ouvre l'espace Stripe où la personne gère ou résilie son abonnement. */
export async function POST(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: "auth" }, 401);
    const profile = await getProfile(user);
    if (!profile.stripe_customer_id) return json({ error: "no_customer" }, 404);
    const session = await getStripe().billingPortal.sessions.create({
      customer: profile.stripe_customer_id,
      return_url: `${config.siteUrl}/#tarifs`,
      locale: "fr",
    });
    return json({ url: session.url });
  } catch (error) {
    return failure(error);
  }
}
