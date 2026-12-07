import Stripe from "stripe";

let client: Stripe | null = null;

export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY manquant");
    client = new Stripe(key);
  }
  return client;
}

export function appUrl() {
  return process.env.APP_URL ?? "http://localhost:3000";
}
