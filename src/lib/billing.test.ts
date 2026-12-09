import type { User } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// --- Base de données en mémoire, avec juste ce que billing.ts utilise ---
type Row = Record<string, unknown>;
const tables: Record<string, Row[]> = { profiles: [], payments: [] };
let nextId = 1;

function query(table: string) {
  const filters: ((r: Row) => boolean)[] = [];
  let op: "select" | "update" | "insert" = "select";
  let values: Row = {};
  let mode: "many" | "single" | "maybe" = "many";
  let limit = Infinity;
  const run = () => {
    const rows = tables[table];
    if (op === "insert") {
      rows.push({ id: nextId++, status: "PENDING", created_at: new Date().toISOString(), ...values });
      return { data: null, error: null };
    }
    const hit = rows.filter((r) => filters.every((f) => f(r)));
    if (op === "update") hit.forEach((r) => Object.assign(r, values));
    const data = hit.slice(0, limit).map((r) => ({ ...r }));
    if (mode === "many") return { data, error: null };
    if (mode === "single" && data.length !== 1) return { data: null, error: { message: "not single" } };
    return { data: data[0] ?? null, error: null };
  };
  const q = {
    select: () => q,
    insert: (v: Row) => ((op = "insert"), (values = v), q),
    update: (v: Row) => ((op = "update"), (values = v), q),
    eq: (k: string, v: unknown) => (filters.push((r) => r[k] === v), q),
    neq: (k: string, v: unknown) => (filters.push((r) => r[k] !== v), q),
    lte: (k: string, v: string) => (filters.push((r) => r[k] != null && String(r[k]) <= v), q),
    order: () => q,
    limit: (n: number) => ((limit = n), q),
    single: () => ((mode = "single"), q),
    maybeSingle: () => ((mode = "maybe"), q),
    then: (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) => Promise.resolve(run()).then(ok, ko),
  };
  return q;
}
vi.mock("./supabase-admin", () => ({ supabaseAdmin: () => ({ from: query }) }));

// --- SumUp simulé ---
const checkouts: Record<string, Row> = {};
const calls: string[] = [];
let cardAccepted = true;
let n = 0;
const reply = (body: unknown, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  process.env.SUMUP_API_KEY = "sup_sk_test";
  process.env.SUMUP_MERCHANT_CODE = "MTEST";
  tables.profiles = [];
  tables.payments = [];
  calls.length = 0;
  cardAccepted = true;
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = (init.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push(`${method} ${url.pathname} ${body ? JSON.stringify(body) : ""}`);
    const m = url.pathname.match(/\/checkouts\/([^/]+)$/);
    if (method === "POST" && url.pathname.endsWith("/customers")) return reply(body, 201);
    if (method === "POST" && url.pathname.endsWith("/checkouts")) {
      const id = `co_${++n}`;
      checkouts[id] = { ...body, id, status: "PENDING" };
      return reply(checkouts[id], 201);
    }
    if (m && method === "GET") return reply(checkouts[m[1]]);
    if (m && method === "PUT") {
      Object.assign(checkouts[m[1]], { status: cardAccepted ? "PAID" : "FAILED", transaction_code: `TX${n}` });
      return reply(checkouts[m[1]]);
    }
    if (m && method === "DELETE") return reply(checkouts[m[1]]);
    if (method === "GET" && url.pathname.endsWith("/payment-instruments"))
      return reply([{ token: "tok_1", active: true, type: "card", card: { last_4_digits: "4242" } }]);
    if (method === "DELETE" && url.pathname.includes("/payment-instruments/")) return reply(null, 204);
    return reply({ message: "non simulé" }, 404);
  });
});
afterEach(() => vi.unstubAllGlobals());

const user = (id: string) => {
  tables.profiles.push({
    id, email: `${id}@exemple.fr`, plan: "free", subscription_status: null, current_period_end: null,
    cancel_at_period_end: false, sumup_customer_created: false, sumup_payment_token: null, card_last4: null,
    failed_attempts: 0, next_retry_at: null,
  });
  return { id, email: `${id}@exemple.fr` } as User;
};
const profile = (id: string) => tables.profiles.find((p) => p.id === id)!;
const past = () => new Date(Date.now() - 60_000).toISOString();

describe("abonnement SumUp", async () => {
  const billing = await import("./billing");

  it("active Fineoption+ après le premier paiement, une seule fois", async () => {
    const u = user("u1");
    const id = await billing.startCheckout(u);
    expect(checkouts[id]).toMatchObject({ purpose: "SETUP_RECURRING_PAYMENT", amount: 4.99, currency: "EUR", customer_id: "u1", merchant_code: "MTEST" });
    expect(await billing.finalizeCheckout(id)).toBe("PENDING");
    Object.assign(checkouts[id], { status: "PAID", payment_instrument: { token: "tok_1" }, transactions: [{ status: "SUCCESSFUL" }] });
    expect(await billing.finalizeCheckout(id)).toBe("PAID");
    expect(await billing.finalizeCheckout(id)).toBe("PAID"); // webhook en double
    expect(profile("u1")).toMatchObject({ plan: "plus", subscription_status: "active", sumup_payment_token: "tok_1", card_last4: "4242" });
    expect(tables.payments).toHaveLength(1);
  });

  it("débite le premier mois si SumUp a remboursé la vérification de carte", async () => {
    const u = user("u2");
    const id = await billing.startCheckout(u);
    Object.assign(checkouts[id], { status: "PAID", payment_instrument: { token: "tok_1" }, transactions: [{ status: "REFUNDED" }] });
    expect(await billing.finalizeCheckout(id)).toBe("PAID");
    expect(tables.payments.filter((p) => p.status === "PAID")).toHaveLength(2);
    expect(profile("u2").plan).toBe("plus");
  });

  it("renouvelle avec la carte enregistrée, sans action de la personne", async () => {
    user("u3");
    Object.assign(profile("u3"), { plan: "plus", subscription_status: "active", current_period_end: past(), sumup_payment_token: "tok_1" });
    expect(await billing.renewDueSubscriptions()).toEqual({ renewed: 1, failed: 0, canceled: 0 });
    const put = calls.find((c) => c.startsWith("PUT"))!;
    expect(put).toContain('"token":"tok_1"');
    expect(put).toContain('"initiator":"merchant"');
    expect(put).toContain('"usage":"recurring"');
    expect(new Date(String(profile("u3").current_period_end)).getTime()).toBeGreaterThan(Date.now());
    expect(await billing.renewDueSubscriptions()).toEqual({ renewed: 0, failed: 0, canceled: 0 });
  });

  it("réessaie après un refus puis repasse en gratuit", async () => {
    user("u4");
    Object.assign(profile("u4"), { plan: "plus", subscription_status: "active", current_period_end: past(), sumup_payment_token: "tok_1" });
    cardAccepted = false;
    await billing.renewDueSubscriptions();
    expect(profile("u4")).toMatchObject({ plan: "plus", subscription_status: "past_due", failed_attempts: 1 });
    for (let i = 0; i < 3; i++) {
      profile("u4").next_retry_at = past();
      await billing.renewDueSubscriptions();
    }
    expect(profile("u4")).toMatchObject({ plan: "free", subscription_status: "canceled" });
  });

  it("résiliation : aucun débit et la carte est oubliée", async () => {
    const u = user("u5");
    Object.assign(profile("u5"), { plan: "plus", subscription_status: "active", current_period_end: past(), sumup_payment_token: "tok_1" });
    expect(await billing.setCancelAtPeriodEnd(u, true)).toBe(true);
    expect(await billing.renewDueSubscriptions()).toEqual({ renewed: 0, failed: 0, canceled: 1 });
    expect(calls.some((c) => c.startsWith("PUT"))).toBe(false);
    expect(calls.some((c) => c.startsWith("DELETE") && c.includes("payment-instruments/tok_1"))).toBe(true);
    expect(profile("u5")).toMatchObject({ plan: "free", subscription_status: "canceled", sumup_payment_token: null });
  });
});
