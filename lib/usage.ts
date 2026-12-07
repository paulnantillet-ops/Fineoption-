import { db } from "./db";
import { getPlan } from "./plans";

export function currentPeriod(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function getUsage(userId: string) {
  const row = await db.usage.findUnique({
    where: { userId_period: { userId, period: currentPeriod() } },
  });
  return row?.messages ?? 0;
}

export function quotaFor(plan: string | null) {
  // En mode développement sans abonnement, on applique le quota Essentiel.
  return getPlan(plan)?.monthlyQuestions ?? getPlan("essentiel")!.monthlyQuestions;
}

export async function incrementUsage(userId: string) {
  const period = currentPeriod();
  await db.usage.upsert({
    where: { userId_period: { userId, period } },
    create: { userId, period, messages: 1 },
    update: { messages: { increment: 1 } },
  });
}

/** Rembourse une question qui a échoué côté service. */
export async function refundUsage(userId: string) {
  await db.usage.updateMany({
    where: { userId, period: currentPeriod(), messages: { gt: 0 } },
    data: { messages: { decrement: 1 } },
  });
}
