import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPlan } from "@/lib/plans";
import { appUrl, stripe } from "@/lib/stripe";

// Formulaire HTML : POST /api/stripe/checkout avec plan=essentiel|premium
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.redirect(new URL("/connexion?suite=/compte", appUrl()), 303);

  const form = await req.formData();
  const plan = getPlan(String(form.get("plan")));
  const price = plan && process.env[plan.stripePriceEnv];
  if (!plan || !price) return Response.json({ error: "Offre inconnue ou prix Stripe non configuré." }, { status: 400 });

  // Déjà abonné : changement d'offre via le portail client
  if (user.subscriptionStatus === "active" || user.subscriptionStatus === "trialing") {
    return Response.redirect(new URL("/compte", appUrl()), 303);
  }

  let customerId = user.stripeCustomerId;
  if (!customerId) {
    const customer = await stripe().customers.create({ email: user.email, name: user.name ?? undefined, metadata: { userId: user.id } });
    customerId = customer.id;
    await db.user.update({ where: { id: user.id }, data: { stripeCustomerId: customerId } });
  }

  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: user.id,
    line_items: [{ price, quantity: 1 }],
    allow_promotion_codes: true,
    locale: "fr",
    subscription_data: { metadata: { userId: user.id } },
    success_url: `${appUrl()}/dashboard?abonnement=ok`,
    cancel_url: `${appUrl()}/compte`,
  });
  return Response.redirect(session.url!, 303);
}
