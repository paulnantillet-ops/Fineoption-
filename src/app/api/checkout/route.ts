import { getUser } from "@/lib/auth";
import { config, ConfigError } from "@/lib/config";
import { failure, json } from "@/lib/http";
import { getProfile } from "@/lib/quota";
import { getStripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Crée la page de paiement Stripe pour l'abonnement Fineoption+. */
export async function POST(request: Request) {
  try {
    const user = await getUser(request);
    if (!user) return json({ error: "auth" }, 401);
    const body = (await request.json().catch(() => null)) as { cgv?: unknown } | null;
    if (body?.cgv !== true) return json({ error: "cgv" }, 400);
    const price = process.env.STRIPE_PRICE_ID;
    if (!price) throw new ConfigError("stripe");

    const stripe = getStripe();
    const profile = await getProfile(user);
    if (profile.plan === "plus") return json({ error: "already" }, 409);

    let customer = profile.stripe_customer_id;
    if (!customer) {
      const created = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { user_id: user.id },
      });
      customer = created.id;
      const { error } = await supabaseAdmin()
        .from("profiles")
        .update({ stripe_customer_id: customer })
        .eq("id", user.id);
      if (error) throw error;
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: user.id,
      line_items: [{ price, quantity: 1 }],
      locale: "fr",
      allow_promotion_codes: true,
      subscription_data: { metadata: { user_id: user.id } },
      success_url: `${config.siteUrl}/?abonnement=ok`,
      cancel_url: `${config.siteUrl}/#tarifs`,
    });
    if (!session.url) throw new Error("Stripe n'a pas renvoyé de page de paiement");
    return json({ url: session.url });
  } catch (error) {
    return failure(error);
  }
}
