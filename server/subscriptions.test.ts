import { describe, expect, it } from "vitest";
import { PLAN_RANK, planAllows, subscriptionIsCurrent } from "./subscriptions";

describe("subscription entitlement rules", () => {
  it("ranks every plan from free to business", () => {
    expect(PLAN_RANK).toEqual({ FREE: 0, STARTER: 1, GROWTH: 2, PRO: 3, BUSINESS: 4 });
  });

  it("allows a plan at or above the required tier", () => {
    expect(planAllows("FREE", "FREE")).toBe(true);
    expect(planAllows("STARTER", "GROWTH")).toBe(false);
    expect(planAllows("GROWTH", "GROWTH")).toBe(true);
    expect(planAllows("BUSINESS", "PRO")).toBe(true);
  });

  it("fails closed for unknown plans", () => {
    expect(planAllows("UNKNOWN", "FREE")).toBe(false);
    expect(planAllows("BUSINESS", "UNKNOWN")).toBe(false);
  });

  it("treats an open-ended subscription as current", () => {
    expect(subscriptionIsCurrent(null)).toBe(true);
    expect(subscriptionIsCurrent(undefined)).toBe(true);
  });

  it("treats a future period end as current and a past period end as expired", () => {
    const now = new Date("2026-01-01T00:00:00.000Z");
    expect(subscriptionIsCurrent(new Date("2026-02-01T00:00:00.000Z"), now)).toBe(true);
    expect(subscriptionIsCurrent(new Date("2025-12-01T00:00:00.000Z"), now)).toBe(false);
  });
});
