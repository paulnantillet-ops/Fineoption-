import SumUp, { APIError, ConflictError } from "@sumup/sdk";
import type { User } from "@prisma/client";
import { db } from "./db";
import { getPlan, type Plan } from "./plans";

// ---------------------------------------------------------------------------
// Abonnements mensuels avec SumUp.
//
// SumUp n'a pas d'objet « abonnement » : l'application gère elle-même le cycle.
// 1. L'abonné paie une première fois via le widget de paiement SumUp, avec
//    purpose = SETUP_RECURRING_PAYMENT : sa carte est enregistrée (jeton) avec
//    son consentement et 3-D Secure.
// 2. Chaque mois, la tâche /api/cron/renew débite la carte enregistrée
//    (paiement initié par le marchand, usage « recurring »).
// 3. Paiement refusé : nouvel essai à J+1, J+3, J+5, puis l'accès est coupé.
// ---------------------------------------------------------------------------

const RETRY_DELAYS_DAYS = [1, 3, 5];

let client: SumUp | null = null;
function sumup() {
  if (!client) {
    const apiKey = process.env.SUMUP_API_KEY;
    if (!apiKey) throw new Error("SUMUP_API_KEY manquant");
    client = new SumUp({ apiKey });
  }
  return client;
}

function merchantCode() {
  const code = process.env.SUMUP_MERCHANT_CODE;
  if (!code) throw new Error("SUMUP_MERCHANT_CODE manquant");
  return code;
}

export function appUrl() {
  return process.env.APP_URL ?? "http://localhost:3000";
}

function addMonth(d: Date) {
  const r = new Date(d);
  const day = r.getUTCDate();
  r.setUTCMonth(r.getUTCMonth() + 1);
  if (r.getUTCDate() < day) r.setUTCDate(0); // 31 janvier → 28/29 février
  return r;
}

function reference(kind: string, userId: string) {
  return `${kind}-${userId}-${Date.now()}`.slice(0, 64);
}

async function ensureCustomer(user: User) {
  if (user.sumupCustomerCreated) return;
  try {
    await sumup().customers.create({
      customer_id: user.id,
      personal_details: { email: user.email, first_name: user.name ?? undefined },
    });
  } catch (e) {
    if (!(e instanceof ConflictError)) throw e; // déjà créé : rien à faire
  }
  await db.user.update({ where: { id: user.id }, data: { sumupCustomerCreated: true } });
}

/**
 * Crée le paiement initial qui enregistre la carte. Utilisé pour un nouvel
 * abonnement, une réactivation ou le remplacement d'une carte refusée.
 * Renvoie l'id du checkout à afficher dans le widget de paiement SumUp.
 */
export async function startSubscriptionCheckout(user: User, plan: Plan) {
  await ensureCustomer(user);
  const checkout_reference = reference("setup", user.id);
  const checkout = await sumup().checkouts.create({
    checkout_reference,
    amount: plan.amount,
    currency: "EUR",
    merchant_code: merchantCode(),
    description: `FinOptim ${plan.name} - abonnement mensuel`,
    customer_id: user.id,
    purpose: "SETUP_RECURRING_PAYMENT",
    return_url: `${appUrl()}/api/billing/webhook`,
  });
  if (!checkout.id) throw new Error("SumUp n'a pas renvoyé d'identifiant de paiement");
  await db.payment.create({
    data: {
      userId: user.id,
      checkoutId: checkout.id,
      checkoutReference: checkout_reference,
      kind: "setup",
      plan: plan.id,
      amount: plan.amount,
      status: "PENDING",
    },
  });
  return checkout.id;
}

/**
 * Vérifie l'état réel d'un paiement auprès de SumUp et met l'abonnement à jour.
 * Idempotent : appelé après le widget, par le webhook, ou les deux.
 */
export async function finalizeCheckout(checkoutId: string) {
  const payment = await db.payment.findUnique({ where: { checkoutId } });
  if (!payment || payment.status !== "PENDING") return payment?.status ?? "UNKNOWN";

  const co = await sumup().checkouts.get(checkoutId);
  if (!co.status || co.status === "PENDING") return "PENDING";

  // Verrou optimiste : un seul appel traite le passage PENDING → état final.
  const claimed = await db.payment.updateMany({
    where: { id: payment.id, status: "PENDING" },
    data: { status: co.status, transactionCode: co.transaction_code ?? null },
  });
  if (claimed.count === 0) return co.status;
  if (co.status !== "PAID" || payment.kind !== "setup") return co.status;

  // Carte enregistrée : on récupère le jeton et les 4 derniers chiffres.
  const instruments = await sumup().customers.listPaymentInstruments(payment.userId);
  const active = instruments.filter((i) => i.active !== false);
  const instrument =
    active.find((i) => i.token && i.token === co.payment_instrument?.token) ?? active[active.length - 1];
  const token = co.payment_instrument?.token ?? instrument?.token;
  if (!token) throw new Error(`Paiement ${checkoutId} réussi mais aucune carte enregistrée`);

  const user = await db.user.findUniqueOrThrow({ where: { id: payment.userId } });
  const plan = getPlan(payment.plan)!;

  // Le montant du paiement initial est-il conservé comme premier mois ?
  // Si SumUp l'a annulé ou remboursé (simple vérification de carte), on
  // débite le premier mois avec la carte enregistrée.
  const kept = (co.transactions ?? []).some((t) => t.status === "SUCCESSFUL");
  let paid = kept;
  if (!kept) paid = await chargeSavedCard(user, plan, "first", token);

  const now = new Date();
  await db.user.update({
    where: { id: user.id },
    data: {
      paymentToken: token,
      cardLast4: instrument?.card?.last_4_digits ?? user.cardLast4,
      ...(paid
        ? {
            plan: plan.id,
            nextPlan: null,
            subscriptionStatus: "active",
            currentPeriodEnd: addMonth(now),
            cancelAtPeriodEnd: false,
            failedAttempts: 0,
            nextRetryAt: null,
          }
        : {}),
    },
  });
  return paid ? "PAID" : "FAILED";
}

/** Débite la carte enregistrée sans intervention de l'abonné. */
async function chargeSavedCard(user: User, plan: Plan, kind: "first" | "renewal", token: string) {
  const checkout_reference = reference(kind, user.id);
  let checkoutId: string | undefined;
  try {
    const co = await sumup().checkouts.create({
      checkout_reference,
      amount: plan.amount,
      currency: "EUR",
      merchant_code: merchantCode(),
      description: `FinOptim ${plan.name} - abonnement mensuel`,
      customer_id: user.id,
    });
    checkoutId = co.id!;
    await db.payment.create({
      data: { userId: user.id, checkoutId, checkoutReference: checkout_reference, kind, plan: plan.id, amount: plan.amount, status: "PENDING" },
    });
    const res = await sumup().checkouts.process(checkoutId, {
      payment_type: "card",
      token,
      customer_id: user.id,
      credentials_on_file: { initiator: "merchant", usage: "recurring" },
    });
    // Un paiement initié par le marchand ne doit pas demander d'action à l'abonné.
    if ("next_step" in res && res.next_step) {
      await sumup().checkouts.deactivate(checkoutId).catch(() => {});
    }
    const final = await sumup().checkouts.get(checkoutId);
    const status = final.status === "PAID" ? "PAID" : "FAILED";
    await db.payment.update({ where: { checkoutId }, data: { status, transactionCode: final.transaction_code ?? null } });
    return status === "PAID";
  } catch (e) {
    if (!(e instanceof APIError)) throw e;
    console.error(`Débit SumUp refusé (${kind}, ${user.id})`, e.status);
    if (checkoutId) await db.payment.update({ where: { checkoutId }, data: { status: "FAILED" } });
    return false;
  }
}

async function forgetCard(user: User) {
  if (user.paymentToken) {
    await sumup().customers.deactivatePaymentInstrument(user.id, user.paymentToken).catch(() => {});
  }
}

/** Renouvelle les abonnements arrivés à échéance. À lancer une fois par jour. */
export async function renewDueSubscriptions() {
  const now = new Date();
  const due = await db.user.findMany({
    where: {
      OR: [
        { subscriptionStatus: "active", currentPeriodEnd: { lte: now } },
        { subscriptionStatus: "past_due", nextRetryAt: { lte: now } },
      ],
    },
    take: 500,
  });
  const report = { renewed: 0, failed: 0, canceled: 0 };

  for (const user of due) {
    if (user.cancelAtPeriodEnd || !user.paymentToken) {
      await forgetCard(user);
      await db.user.update({
        where: { id: user.id },
        data: { subscriptionStatus: "canceled", paymentToken: null, cardLast4: null, cancelAtPeriodEnd: false, nextRetryAt: null },
      });
      report.canceled++;
      continue;
    }
    const plan = getPlan(user.nextPlan ?? user.plan)!;
    const ok = await chargeSavedCard(user, plan, "renewal", user.paymentToken);
    if (ok) {
      // On garde la date anniversaire, même après des relances.
      let end = user.currentPeriodEnd ?? now;
      while (end <= now) end = addMonth(end);
      await db.user.update({
        where: { id: user.id },
        data: { subscriptionStatus: "active", plan: plan.id, nextPlan: null, currentPeriodEnd: end, failedAttempts: 0, nextRetryAt: null },
      });
      report.renewed++;
    } else if (user.failedAttempts >= RETRY_DELAYS_DAYS.length) {
      await db.user.update({ where: { id: user.id }, data: { subscriptionStatus: "canceled", nextRetryAt: null } });
      report.canceled++;
    } else {
      await db.user.update({
        where: { id: user.id },
        data: {
          subscriptionStatus: "past_due",
          failedAttempts: user.failedAttempts + 1,
          nextRetryAt: new Date(now.getTime() + RETRY_DELAYS_DAYS[user.failedAttempts] * 86_400_000),
        },
      });
      report.failed++;
    }
  }
  return report;
}
