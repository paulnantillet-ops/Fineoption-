import type Stripe from "stripe";
import { db } from "@/lib/db";
import { planFromPriceId } from "@/lib/plans";
import { stripe } from "@/lib/stripe";

export const runtime = "nodejs";

async function syncSubscription(sub: Stripe.Subscription) {
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const item = sub.items.data[0];
  const data = {
    subscriptionId: sub.id,
    subscriptionStatus: sub.status,
    plan: planFromPriceId(item?.price.id) ?? null,
    currentPeriodEnd: item ? new Date(item.current_period_end * 1000) : null,
  };
  const userId = sub.metadata?.userId;
  if (userId) {
    await db.user.update({ where: { id: userId }, data: { ...data, stripeCustomerId: customerId } });
  } else {
    await db.user.updateMany({ where: { stripeCustomerId: customerId }, data });
  }
}

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return new Response("Signature manquante", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return new Response("Signature invalide", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      if (s.mode === "subscription" && s.subscription) {
        const subId = typeof s.subscription === "string" ? s.subscription : s.subscription.id;
        await syncSubscription(await stripe().subscriptions.retrieve(subId));
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object);
      break;
  }
  return Response.json({ received: true });
}
