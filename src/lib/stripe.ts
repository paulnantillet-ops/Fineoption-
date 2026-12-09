import Stripe from "stripe";
import { ConfigError } from "./config";

let stripe: Stripe | null = null;

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new ConfigError("stripe");
  stripe ??= new Stripe(key);
  return stripe;
}

/** Statuts Stripe qui donnent accès à Fineoption+. Un paiement en retard garde l'accès pendant que Stripe réessaie. */
const PLUS_STATUSES = new Set(["active", "trialing", "past_due"]);

export const planForStatus = (status: string | null | undefined): "free" | "plus" =>
  status && PLUS_STATUSES.has(status) ? "plus" : "free";
