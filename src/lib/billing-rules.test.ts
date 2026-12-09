import { describe, expect, it } from "vitest";
import { addMonth, afterRenewal, checkoutReference, planForStatus } from "./billing-rules";

const now = new Date("2027-03-10T06:00:00Z");

describe("abonnement", () => {
  it("passe au même jour du mois suivant, ou à la fin du mois", () => {
    expect(addMonth(new Date("2027-01-15T10:00:00Z")).toISOString()).toBe("2027-02-15T10:00:00.000Z");
    expect(addMonth(new Date("2027-01-31T10:00:00Z")).toISOString()).toBe("2027-02-28T10:00:00.000Z");
  });

  it("donne accès pendant les nouvelles tentatives, pas après l'arrêt", () => {
    expect(planForStatus("active")).toBe("plus");
    expect(planForStatus("past_due")).toBe("plus");
    expect(planForStatus("canceled")).toBe("free");
    expect(planForStatus(null)).toBe("free");
  });

  it("renouvelle à la date anniversaire, même payé en retard", () => {
    const update = afterRenewal({ subscription_status: "past_due", current_period_end: "2027-03-05T06:00:00Z", failed_attempts: 2 }, true, now);
    expect(update).toMatchObject({ plan: "plus", subscription_status: "active", failed_attempts: 0, next_retry_at: null });
    expect(update.current_period_end).toBe("2027-04-05T06:00:00.000Z");
  });

  it("réessaie à J+1, J+3, J+5 puis arrête l'abonnement", () => {
    let state = { subscription_status: "active", current_period_end: "2027-03-10T05:00:00Z", failed_attempts: 0 };
    const retries: string[] = [];
    for (let i = 0; i < 3; i++) {
      const update = afterRenewal(state, false, now);
      expect(update.subscription_status).toBe("past_due");
      expect(update.plan).toBe("plus");
      retries.push(update.next_retry_at!);
      state = { ...state, ...update };
    }
    expect(retries).toEqual(["2027-03-11T06:00:00.000Z", "2027-03-13T06:00:00.000Z", "2027-03-15T06:00:00.000Z"]);
    expect(afterRenewal(state, false, now)).toMatchObject({ plan: "free", subscription_status: "canceled" });
  });

  it("limite la référence de paiement à 64 caractères", () => {
    expect(checkoutReference("renewal", "8f14e45f-ceea-467a-9575-1e2a3f0c9d11", 1_800_000_000_000).length).toBeLessThanOrEqual(64);
  });
});
