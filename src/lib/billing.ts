import SumUp, { APIError, ConflictError } from "@sumup/sdk";
import type { User } from "@supabase/supabase-js";
import { afterRenewal, addMonth, checkoutReference, PLUS_PRICE_EUR } from "./billing-rules";
import { config, ConfigError } from "./config";
import { supabaseAdmin } from "./supabase-admin";

// ---------------------------------------------------------------------------
// Abonnement Fineoption+ payé avec SumUp.
//
// SumUp n'a pas d'objet « abonnement » : le site gère lui-même le cycle.
// 1. Premier paiement dans le formulaire de carte SumUp (purpose =
//    SETUP_RECURRING_PAYMENT) : la carte est enregistrée avec l'accord de la
//    personne et 3-D Secure.
// 2. Chaque jour, /api/cron/renew débite les cartes arrivées à échéance
//    (paiement initié par le marchand, usage « recurring »).
// 3. Paiement refusé : nouvel essai à J+1, J+3, J+5, puis retour à la formule gratuite.
// ---------------------------------------------------------------------------

const DESCRIPTION = "Fineoption+ - abonnement mensuel";

let client: SumUp | null = null;
function sumup() {
  const apiKey = process.env.SUMUP_API_KEY;
  if (!apiKey) throw new ConfigError("sumup");
  client ??= new SumUp({ apiKey });
  return client;
}

function merchantCode() {
  const code = process.env.SUMUP_MERCHANT_CODE;
  if (!code) throw new ConfigError("sumup");
  return code;
}

async function must<T>(query: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

type BillingProfile = {
  id: string;
  email: string | null;
  plan: "free" | "plus";
  subscription_status: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  sumup_customer_created: boolean;
  sumup_payment_token: string | null;
  card_last4: string | null;
  failed_attempts: number;
  next_retry_at: string | null;
};

const PROFILE_COLUMNS =
  "id, email, plan, subscription_status, current_period_end, cancel_at_period_end, sumup_customer_created, sumup_payment_token, card_last4, failed_attempts, next_retry_at";

async function loadProfile(userId: string): Promise<BillingProfile> {
  const profile = await must(supabaseAdmin().from("profiles").select(PROFILE_COLUMNS).eq("id", userId).single<BillingProfile>());
  if (!profile) throw new Error("Profil introuvable");
  return profile;
}

async function updateProfile(userId: string, values: Partial<BillingProfile>) {
  await must(supabaseAdmin().from("profiles").update(values).eq("id", userId));
}

/** Ce que la personne voit dans « Gérer mon abonnement ». */
export async function getSubscription(user: User) {
  const p = await loadProfile(user.id);
  const payments = await must(
    supabaseAdmin()
      .from("payments")
      .select("created_at, amount, status")
      .eq("user_id", user.id)
      .neq("status", "PENDING")
      .order("created_at", { ascending: false })
      .limit(12),
  );
  return {
    status: p.subscription_status,
    currentPeriodEnd: p.current_period_end,
    cancelAtPeriodEnd: p.cancel_at_period_end,
    cardLast4: p.card_last4,
    nextRetryAt: p.next_retry_at,
    payments: (payments ?? []) as { created_at: string; amount: number; status: string }[],
  };
}

/**
 * Crée le paiement qui enregistre la carte : nouvel abonnement, reprise après
 * un arrêt, ou carte remplacée après un refus. Renvoie l'identifiant du paiement
 * à afficher dans le formulaire de carte SumUp.
 */
export async function startCheckout(user: User) {
  const p = await loadProfile(user.id);
  if (!p.sumup_customer_created) {
    try {
      await sumup().customers.create({ customer_id: user.id, personal_details: { email: user.email ?? undefined } });
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error; // déjà créé chez SumUp
    }
    await updateProfile(user.id, { sumup_customer_created: true });
  }
  const reference = checkoutReference("setup", user.id);
  const checkout = await sumup().checkouts.create({
    checkout_reference: reference,
    amount: PLUS_PRICE_EUR,
    currency: "EUR",
    merchant_code: merchantCode(),
    description: DESCRIPTION,
    customer_id: user.id,
    purpose: "SETUP_RECURRING_PAYMENT",
    return_url: `${config.siteUrl}/api/sumup/webhook`,
  });
  if (!checkout.id) throw new Error("SumUp n'a pas renvoyé de paiement");
  await must(
    supabaseAdmin().from("payments").insert({
      user_id: user.id,
      checkout_id: checkout.id,
      checkout_reference: reference,
      kind: "setup",
      amount: PLUS_PRICE_EUR,
    }),
  );
  return checkout.id;
}

/** Le paiement appartient-il à cette personne ? */
export async function ownsCheckout(userId: string, checkoutId: string) {
  const row = await must(
    supabaseAdmin().from("payments").select("user_id").eq("checkout_id", checkoutId).maybeSingle<{ user_id: string }>(),
  );
  return row?.user_id === userId;
}

/**
 * Vérifie l'état réel d'un paiement chez SumUp et met l'abonnement à jour.
 * Sans risque si on l'appelle plusieurs fois (formulaire puis webhook).
 */
export async function finalizeCheckout(checkoutId: string): Promise<string> {
  const db = supabaseAdmin();
  const payment = await must(
    db
      .from("payments")
      .select("id, user_id, kind, status")
      .eq("checkout_id", checkoutId)
      .maybeSingle<{ id: number; user_id: string; kind: string; status: string }>(),
  );
  if (!payment) return "UNKNOWN";
  if (payment.status !== "PENDING") return payment.status;

  const checkout = await sumup().checkouts.get(checkoutId);
  if (!checkout.status || checkout.status === "PENDING") return "PENDING";

  // Un seul appel traite le passage de « en attente » à l'état final.
  const claimed = await must(
    db
      .from("payments")
      .update({ status: checkout.status, transaction_code: checkout.transaction_code ?? null })
      .eq("id", payment.id)
      .eq("status", "PENDING")
      .select("id"),
  );
  if (!claimed?.length) return checkout.status;
  if (checkout.status !== "PAID" || payment.kind !== "setup") return checkout.status;

  // Carte enregistrée : jeton et 4 derniers chiffres.
  const instruments = (await sumup().customers.listPaymentInstruments(payment.user_id)).filter((i) => i.active !== false);
  const savedToken = checkout.payment_instrument?.token;
  const instrument = instruments.find((i) => i.token && i.token === savedToken) ?? instruments[instruments.length - 1];
  const token = savedToken ?? instrument?.token;
  if (!token) throw new Error(`Paiement ${checkoutId} réussi mais aucune carte enregistrée`);

  // Le premier paiement compte comme premier mois, sauf si SumUp l'a annulé
  // ou remboursé (simple vérification de la carte) : on débite alors le mois.
  const kept = (checkout.transactions ?? []).some((t) => t.status === "SUCCESSFUL");
  const paid = kept || (await chargeSavedCard(payment.user_id, token, "first"));

  await updateProfile(payment.user_id, {
    sumup_payment_token: token,
    card_last4: instrument?.card?.last_4_digits ?? null,
    ...(paid
      ? {
          plan: "plus" as const,
          subscription_status: "active",
          current_period_end: addMonth(new Date()).toISOString(),
          cancel_at_period_end: false,
          failed_attempts: 0,
          next_retry_at: null,
        }
      : {}),
  });
  return paid ? "PAID" : "FAILED";
}

/** Débite la carte enregistrée, sans que la personne ait à intervenir. */
async function chargeSavedCard(userId: string, token: string, kind: "first" | "renewal") {
  const db = supabaseAdmin();
  const reference = checkoutReference(kind, userId);
  let checkoutId: string | undefined;
  try {
    const checkout = await sumup().checkouts.create({
      checkout_reference: reference,
      amount: PLUS_PRICE_EUR,
      currency: "EUR",
      merchant_code: merchantCode(),
      description: DESCRIPTION,
      customer_id: userId,
    });
    checkoutId = checkout.id!;
    await must(
      db.from("payments").insert({ user_id: userId, checkout_id: checkoutId, checkout_reference: reference, kind, amount: PLUS_PRICE_EUR }),
    );
    const response = await sumup().checkouts.process(checkoutId, {
      payment_type: "card",
      token,
      customer_id: userId,
      credentials_on_file: { initiator: "merchant", usage: "recurring" },
    });
    // Un débit initié par le site ne doit demander aucune action à la personne.
    if ("next_step" in response && response.next_step) await sumup().checkouts.deactivate(checkoutId).catch(() => {});
    const result = await sumup().checkouts.get(checkoutId);
    const status = result.status === "PAID" ? "PAID" : "FAILED";
    await must(db.from("payments").update({ status, transaction_code: result.transaction_code ?? null }).eq("checkout_id", checkoutId));
    return status === "PAID";
  } catch (error) {
    if (!(error instanceof APIError)) throw error;
    console.error(`Débit SumUp refusé (${kind})`, error.status);
    if (checkoutId) await must(db.from("payments").update({ status: "FAILED" }).eq("checkout_id", checkoutId));
    return false;
  }
}

/** Résilier en fin de mois payé, ou reprendre avant cette date. */
export async function setCancelAtPeriodEnd(user: User, cancel: boolean) {
  const p = await loadProfile(user.id);
  if (p.subscription_status !== "active" && p.subscription_status !== "past_due") return false;
  await updateProfile(user.id, { cancel_at_period_end: cancel });
  return true;
}

/** Renouvelle les abonnements arrivés à échéance. Lancé une fois par jour. */
export async function renewDueSubscriptions(now = new Date()) {
  const db = supabaseAdmin();
  const iso = now.toISOString();
  const [due, retries] = await Promise.all([
    must(db.from("profiles").select(PROFILE_COLUMNS).eq("subscription_status", "active").lte("current_period_end", iso).limit(500)),
    must(db.from("profiles").select(PROFILE_COLUMNS).eq("subscription_status", "past_due").lte("next_retry_at", iso).limit(500)),
  ]);
  const report = { renewed: 0, failed: 0, canceled: 0 };

  for (const p of [...(due ?? []), ...(retries ?? [])] as BillingProfile[]) {
    if (p.cancel_at_period_end || !p.sumup_payment_token) {
      if (p.sumup_payment_token) {
        await sumup().customers.deactivatePaymentInstrument(p.id, p.sumup_payment_token).catch(() => {});
      }
      await updateProfile(p.id, {
        plan: "free",
        subscription_status: "canceled",
        sumup_payment_token: null,
        card_last4: null,
        cancel_at_period_end: false,
        next_retry_at: null,
      });
      report.canceled++;
      continue;
    }
    const paid = await chargeSavedCard(p.id, p.sumup_payment_token, "renewal");
    const update = afterRenewal(p, paid, now);
    await updateProfile(p.id, update);
    if (paid) report.renewed++;
    else if (update.subscription_status === "canceled") report.canceled++;
    else report.failed++;
  }
  return report;
}
