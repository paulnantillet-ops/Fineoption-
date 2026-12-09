import type Stripe from "stripe";
import { ConfigError } from "@/lib/config";
import { failure, json } from "@/lib/http";
import { getStripe, planForStatus } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id ?? null;

async function must(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}

/** Stripe prévient ici quand un abonnement commence, change ou s'arrête. */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return failure(new ConfigError("stripe"));
  const signature = request.headers.get("stripe-signature");
  if (!signature) return json({ error: "signature" }, 400);

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return json({ error: "signature" }, 400);
  }

  try {
    const db = supabaseAdmin();
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        if (session.mode === "subscription" && session.client_reference_id) {
          await must(
            db
              .from("profiles")
              .update({
                plan: "plus",
                stripe_customer_id: idOf(session.customer),
                stripe_subscription_id: idOf(session.subscription),
                subscription_status: "active",
              })
              .eq("id", session.client_reference_id),
          );
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const status = event.type === "customer.subscription.deleted" ? "canceled" : subscription.status;
        const customer = idOf(subscription.customer);
        if (customer) {
          await must(
            db
              .from("profiles")
              .update({ plan: planForStatus(status), stripe_subscription_id: subscription.id, subscription_status: status })
              .eq("stripe_customer_id", customer),
          );
        }
        break;
      }
      default:
        break;
    }
    return json({ received: true });
  } catch (error) {
    return failure(error);
  }
}
