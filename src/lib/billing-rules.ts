// Règles de l'abonnement Fineoption+, sans accès au réseau : faciles à tester.

/** Prix mensuel de Fineoption+, en euros. Change aussi « 4,99 € » dans Pricing.tsx et les CGV. */
export const PLUS_PRICE_EUR = 4.99;

/** Après un paiement refusé : nouvel essai 1, 3 puis 5 jours plus tard, puis l'abonnement s'arrête. */
export const RETRY_DELAYS_DAYS = [1, 3, 5];

const DAY = 86_400_000;

/** Même jour le mois suivant (31 janvier → fin février). */
export function addMonth(date: Date): Date {
  const next = new Date(date);
  const day = next.getUTCDate();
  next.setUTCMonth(next.getUTCMonth() + 1);
  if (next.getUTCDate() < day) next.setUTCDate(0);
  return next;
}

/** Statuts qui donnent accès à Fineoption+. Un paiement refusé garde l'accès pendant les nouvelles tentatives. */
export const planForStatus = (status: string | null | undefined): "free" | "plus" =>
  status === "active" || status === "past_due" ? "plus" : "free";

export type BillingState = {
  subscription_status: string | null;
  current_period_end: string | null;
  failed_attempts: number;
};

export type RenewalUpdate = {
  plan: "free" | "plus";
  subscription_status: "active" | "past_due" | "canceled";
  current_period_end?: string;
  failed_attempts: number;
  next_retry_at: string | null;
};

/** Nouvel état après une tentative de renouvellement. */
export function afterRenewal(state: BillingState, paid: boolean, now = new Date()): RenewalUpdate {
  if (paid) {
    // On garde la date anniversaire, même après des relances.
    let end = state.current_period_end ? new Date(state.current_period_end) : now;
    while (end <= now) end = addMonth(end);
    return { plan: "plus", subscription_status: "active", current_period_end: end.toISOString(), failed_attempts: 0, next_retry_at: null };
  }
  const attempts = state.failed_attempts;
  if (attempts >= RETRY_DELAYS_DAYS.length) {
    return { plan: "free", subscription_status: "canceled", failed_attempts: attempts + 1, next_retry_at: null };
  }
  return {
    plan: "plus",
    subscription_status: "past_due",
    failed_attempts: attempts + 1,
    next_retry_at: new Date(now.getTime() + RETRY_DELAYS_DAYS[attempts] * DAY).toISOString(),
  };
}

/** Référence unique d'un paiement, 64 caractères au plus (limite SumUp). */
export const checkoutReference = (kind: string, userId: string, now = Date.now()) => `${kind}-${userId}-${now}`.slice(0, 64);
