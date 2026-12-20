import { and, count, eq, gte, sql } from "drizzle-orm";
import { aiUsage, products, subscriptionPlans, subscriptions } from "../drizzle/schema";
import { getDb } from "./db";

export type PlatformDatabase = NonNullable<Awaited<ReturnType<typeof getDb>>>;

export const PLAN_RANK: Record<string, number> = { FREE: 0, STARTER: 1, GROWTH: 2, PRO: 3, BUSINESS: 4 };

export function planAllows(currentPlan: string, minimumPlan: string) {
  return (PLAN_RANK[currentPlan] ?? -1) >= (PLAN_RANK[minimumPlan] ?? Number.MAX_SAFE_INTEGER);
}

export function subscriptionIsCurrent(currentPeriodEnd: Date | null | undefined, now = new Date()) {
  return !currentPeriodEnd || currentPeriodEnd.getTime() > now.getTime();
}

export function templateAccessIsConsistent(access: "Free" | "Premium", minimumPlan: string) {
  return access === "Free" ? minimumPlan === "FREE" : (PLAN_RANK[minimumPlan] ?? -1) >= PLAN_RANK.GROWTH;
}

export async function ensureFreeSubscription(db: PlatformDatabase, businessId: number) {
  const [freePlan] = await db.select({ id: subscriptionPlans.id }).from(subscriptionPlans)
    .where(eq(subscriptionPlans.code, "FREE")).limit(1);
  if (!freePlan) throw new Error("The FREE subscription plan has not been seeded.");
  await db.insert(subscriptions).values({ businessId, planId: freePlan.id, status: "active" })
    .onConflictDoNothing({ target: subscriptions.businessId });
}

export async function getBusinessPlan(db: PlatformDatabase, businessId: number) {
  const [current] = await db.select({
    plan: subscriptionPlans,
    subscriptionStatus: subscriptions.status,
    currentPeriodEnd: subscriptions.currentPeriodEnd,
  })
    .from(subscriptions)
    .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
    .where(and(eq(subscriptions.businessId, businessId), eq(subscriptions.status, "active"), eq(subscriptionPlans.active, true)))
    .limit(1);
  if (current && subscriptionIsCurrent(current.currentPeriodEnd)) {
    return { ...current.plan, subscriptionStatus: current.subscriptionStatus, expired: false };
  }
  const [free] = await db.select().from(subscriptionPlans)
    .where(eq(subscriptionPlans.code, "FREE")).limit(1);
  if (!free) throw new Error("The FREE subscription plan has not been seeded.");
  return {
    ...free,
    subscriptionStatus: current ? "expired" : "active",
    expired: Boolean(current),
  };
}

export async function getBusinessPlanUsage(db: PlatformDatabase, businessId: number) {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [productCount] = await db.select({ value: count() }).from(products)
    .where(and(eq(products.businessId, businessId), eq(products.status, "active")));
  const [tokenUsage] = await db.select({
    value: sql<number>`COALESCE(SUM(${aiUsage.totalTokens}), 0)::int`,
  }).from(aiUsage).where(and(eq(aiUsage.businessId, businessId), gte(aiUsage.createdAt, thirtyDaysAgo)));
  return {
    activeProducts: productCount?.value ?? 0,
    aiTokensLast30Days: tokenUsage?.value ?? 0,
  };
}
