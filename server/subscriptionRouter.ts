import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, subscriptionPlans, subscriptionRequests, subscriptions } from "../drizzle/schema";
import { getDb } from "./db";
import { assertBusinessAccess } from "./platformRouter";
import { getBusinessPlan, getBusinessPlanUsage } from "./subscriptions";
import { protectedProcedure, publicProcedure, router as createRouter } from "./_core/trpc";

const businessInput = z.object({ businessId: z.number().int().positive() });

export const subscriptionRouter = createRouter({
  plans: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
    return db.select().from(subscriptionPlans)
      .where(eq(subscriptionPlans.active, true)).orderBy(subscriptionPlans.sortOrder);
  }),

  summary: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "billing");
    const [subscription] = await db.select({
      status: subscriptions.status,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
    }).from(subscriptions).where(eq(subscriptions.businessId, input.businessId)).limit(1);
    const plan = await getBusinessPlan(db, input.businessId);
    const usage = await getBusinessPlanUsage(db, input.businessId);
    const [pendingRequest] = await db.select({
      id: subscriptionRequests.id,
      requestedPlan: subscriptionPlans.name,
      status: subscriptionRequests.status,
    }).from(subscriptionRequests)
      .innerJoin(subscriptionPlans, eq(subscriptionRequests.requestedPlanId, subscriptionPlans.id))
      .where(and(eq(subscriptionRequests.businessId, input.businessId), eq(subscriptionRequests.status, "new")))
      .orderBy(desc(subscriptionRequests.createdAt)).limit(1);
    return { plan, subscription: subscription ?? { status: "active", currentPeriodStart: null, currentPeriodEnd: null }, usage, pendingRequest: pendingRequest ?? null };
  }),

  requestPlanChange: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    planCode: z.enum(["FREE", "STARTER", "GROWTH", "PRO", "BUSINESS"]),
    note: z.string().trim().max(1000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "billing");
    const [requestedPlan] = await db.select().from(subscriptionPlans).where(and(
      eq(subscriptionPlans.code, input.planCode), eq(subscriptionPlans.active, true),
    )).limit(1);
    if (!requestedPlan) throw new TRPCError({ code: "NOT_FOUND", message: "That plan is not currently available." });
    const currentPlan = await getBusinessPlan(db, input.businessId);
    if (currentPlan.id === requestedPlan.id) throw new TRPCError({ code: "BAD_REQUEST", message: "This business is already on that plan." });
    const [pending] = await db.select({ id: subscriptionRequests.id }).from(subscriptionRequests).where(and(
      eq(subscriptionRequests.businessId, input.businessId), eq(subscriptionRequests.status, "new"),
    )).limit(1);
    if (pending) throw new TRPCError({ code: "CONFLICT", message: "A plan change request is already awaiting review." });
    const [created] = await db.insert(subscriptionRequests).values({
      businessId: input.businessId, userId: ctx.user.id,
      requestedPlanId: requestedPlan.id, note: input.note ?? null,
    }).returning({ id: subscriptionRequests.id });
    if (!created) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Your plan change request could not be saved." });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "subscription.change_requested", entityType: "subscription_request",
      entityId: String(created.id), metadata: { requestedPlanCode: requestedPlan.code },
    });
    return { requestId: created.id, status: "new" as const };
  }),
});
