import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, orders, paymentAccounts, paymentRefunds, payments } from "../drizzle/schema";
import { assertBusinessAccess } from "./platformRouter";
import { createPaystackRefund, decryptPaymentSecret, encryptPaymentSecret, initializePaystackTransaction } from "./payments/paystack";
import { protectedProcedure, router } from "./_core/trpc";

const businessInput = z.object({ businessId: z.number().int().positive() });

export const paymentRouter = router({
  paystackConfig: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "payments");
    const [account] = await db.select({
      publicKey: paymentAccounts.publicKey,
      enabled: paymentAccounts.enabled,
      updatedAt: paymentAccounts.updatedAt,
    }).from(paymentAccounts).where(and(
      eq(paymentAccounts.businessId, input.businessId),
      eq(paymentAccounts.provider, "paystack"),
    )).limit(1);
    return account ? { configured: true, ...account } : { configured: false, publicKey: null, enabled: false, updatedAt: null };
  }),

  configurePaystack: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    publicKey: z.string().trim().min(20).max(160),
    secretKey: z.string().trim().min(20).max(200),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "payments");
    const testMode = input.secretKey.startsWith("sk_test_") && input.publicKey.startsWith("pk_test_");
    const liveMode = input.secretKey.startsWith("sk_live_") && input.publicKey.startsWith("pk_live_");
    if (!testMode && !liveMode) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Use a matching Paystack test-key pair or live-key pair." });
    }
    let encryptedSecret: string;
    try {
      encryptedSecret = encryptPaymentSecret(input.secretKey);
    } catch {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Payment credential encryption is not configured. Set PAYMENT_ENCRYPTION_KEY on the server first." });
    }
    await db.insert(paymentAccounts).values({
      businessId: input.businessId, provider: "paystack", publicKey: input.publicKey,
      encryptedSecret, enabled: true,
    }).onConflictDoUpdate({
      target: [paymentAccounts.businessId, paymentAccounts.provider],
      set: { publicKey: input.publicKey, encryptedSecret, enabled: true, updatedAt: new Date() },
    });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "payment_account.configured", entityType: "payment_account", entityId: "paystack",
      metadata: { provider: "paystack", mode: testMode ? "test" : "live" },
    });
    return { success: true, provider: "paystack", mode: testMode ? "test" : "live" };
  }),

  disablePaystack: protectedProcedure.input(businessInput).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "payments");
    await db.update(paymentAccounts).set({ enabled: false, updatedAt: new Date() }).where(and(
      eq(paymentAccounts.businessId, input.businessId),
      eq(paymentAccounts.provider, "paystack"),
    ));
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "payment_account.disabled", entityType: "payment_account", entityId: "paystack",
    });
    return { success: true };
  }),

  list: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "payments");
    return db.select({
      id: payments.id, orderId: payments.orderId, provider: payments.provider,
      reference: payments.reference, amount: payments.amount, currency: payments.currency,
      status: payments.status, channel: payments.channel, paidAt: payments.paidAt,
      createdAt: payments.createdAt,
    }).from(payments).where(eq(payments.businessId, input.businessId))
      .orderBy(desc(payments.createdAt)).limit(100);
  }),

  initializePaystack: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    orderId: z.number().int().positive(),
    customerEmail: z.string().trim().email().max(320),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "payments");
    const [account] = await db.select().from(paymentAccounts).where(and(
      eq(paymentAccounts.businessId, input.businessId),
      eq(paymentAccounts.provider, "paystack"),
      eq(paymentAccounts.enabled, true),
    )).limit(1);
    if (!account) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Connect this business's Paystack account before collecting online payments." });
    const [order] = await db.select().from(orders).where(and(
      eq(orders.id, input.orderId), eq(orders.businessId, input.businessId),
    )).limit(1);
    if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    if (order.status === "cancelled" || order.paymentStatus === "paid") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "This order cannot accept another payment." });
    }
    if (!Number.isSafeInteger(Math.round(Number(order.total) * 100)) || Number(order.total) <= 0) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "This order has an invalid payment amount." });
    }
    let secret: string;
    try { secret = decryptPaymentSecret(account.encryptedSecret); }
    catch { throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The saved Paystack credential cannot be decrypted. Reconnect the account." }); }

    const reference = `NS-${order.id}-${randomUUID().replace(/-/g, "").slice(0, 18)}`;
    const paymentId = await db.transaction(async tx => {
      const [reserved] = await tx.update(orders).set({ paymentStatus: "pending" }).where(and(
        eq(orders.id, order.id), eq(orders.businessId, input.businessId),
        inArray(orders.paymentStatus, ["unpaid", "failed"]),
      )).returning({ id: orders.id });
      if (!reserved) throw new TRPCError({ code: "CONFLICT", message: "A payment is already pending or this order has already been paid." });
      const [payment] = await tx.insert(payments).values({
        businessId: input.businessId, orderId: order.id, provider: "paystack",
        reference, amount: order.total, currency: order.currency, status: "initializing",
      }).returning({ id: payments.id });
      if (!payment) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Payment attempt could not be recorded." });
      return payment.id;
    });

    try {
      const initialized = await initializePaystackTransaction(secret, {
        email: input.customerEmail,
        amountKobo: Math.round(Number(order.total) * 100),
        reference,
        metadata: { businessId: input.businessId, orderId: order.id, orderNumber: order.orderNumber },
      });
      await db.transaction(async tx => {
        await tx.update(payments).set({
          status: "pending", authorizationUrl: initialized.authorization_url, updatedAt: new Date(),
        }).where(eq(payments.id, paymentId));
        await tx.insert(auditLogs).values({
          businessId: input.businessId, actorUserId: ctx.user.id,
          action: "payment.initialized", entityType: "payment", entityId: String(paymentId),
          metadata: { provider: "paystack", reference, amount: order.total },
        });
      });
      return { authorizationUrl: initialized.authorization_url, reference };
    } catch (error) {
      await db.transaction(async tx => {
        await tx.update(payments).set({ status: "failed", updatedAt: new Date() }).where(eq(payments.id, paymentId));
        await tx.update(orders).set({ paymentStatus: "failed" }).where(and(
          eq(orders.id, order.id), eq(orders.paymentStatus, "pending"),
        ));
      });
      console.error("[Paystack] Transaction initialization failed:", error instanceof Error ? error.message : "unknown error");
      throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Paystack could not start this payment. Check the merchant account and try again." });
    }
  }),

  refunds: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "payments");
    return db.select().from(paymentRefunds).where(eq(paymentRefunds.businessId, input.businessId))
      .orderBy(desc(paymentRefunds.createdAt)).limit(100);
  }),

  financialSummary: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "payments");
    const [collected] = await db.select({ amount: sql<string>`coalesce(sum(${payments.amount}), 0)` })
      .from(payments).where(and(eq(payments.businessId, input.businessId), eq(payments.status, "paid")));
    const [refunded] = await db.select({ amount: sql<string>`coalesce(sum(${paymentRefunds.amount}), 0)` })
      .from(paymentRefunds).where(and(eq(paymentRefunds.businessId, input.businessId), inArray(paymentRefunds.status, ["pending", "processed", "success"])));
    const [pending] = await db.select({ amount: sql<string>`coalesce(sum(${payments.amount}), 0)` })
      .from(payments).where(and(eq(payments.businessId, input.businessId), eq(payments.status, "pending")));
    return { grossCollected: collected?.amount ?? "0", refundsInProgressOrCompleted: refunded?.amount ?? "0", pendingPayments: pending?.amount ?? "0", netAfterRefunds: (Number(collected?.amount ?? 0) - Number(refunded?.amount ?? 0)).toFixed(2), currency: "NGN" };
  }),

  refund: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), paymentId: z.number().int().positive(),
    amount: z.number().positive().optional(), reason: z.string().trim().max(500).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "payments");
    const [payment] = await db.select().from(payments).where(and(
      eq(payments.id, input.paymentId), eq(payments.businessId, input.businessId),
    )).limit(1);
    if (!payment) throw new TRPCError({ code: "NOT_FOUND", message: "Payment not found." });
    if (payment.provider !== "paystack" || payment.status !== "paid") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Only successfully collected Paystack payments can be refunded." });
    }
    const [account] = await db.select().from(paymentAccounts).where(and(
      eq(paymentAccounts.businessId, input.businessId), eq(paymentAccounts.provider, "paystack"), eq(paymentAccounts.enabled, true),
    )).limit(1);
    if (!account) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Reconnect the business's Paystack account before issuing a refund." });
    let secret: string;
    try { secret = decryptPaymentSecret(account.encryptedSecret); }
    catch { throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The saved Paystack credential cannot be decrypted. Reconnect the account." }); }
    const reservation = await db.transaction(async tx => {
      const [lockedPayment] = await tx.select().from(payments).where(and(
        eq(payments.id, payment.id), eq(payments.businessId, input.businessId),
      )).for("update").limit(1);
      if (!lockedPayment || lockedPayment.status !== "paid") throw new TRPCError({ code: "CONFLICT", message: "Payment state changed. Refresh and try again." });
      const prior = await tx.select({ amount: paymentRefunds.amount }).from(paymentRefunds).where(and(
        eq(paymentRefunds.paymentId, payment.id), inArray(paymentRefunds.status, ["initializing", "pending", "processed", "success"]),
      ));
      const remaining = Math.max(0, Number(lockedPayment.amount) - prior.reduce((sum, row) => sum + Number(row.amount), 0));
      const amount = input.amount ?? remaining;
      if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `Refund amount must be greater than zero and no more than the remaining ${remaining.toFixed(2)} NGN.` });
      }
      const [refund] = await tx.insert(paymentRefunds).values({
        businessId: input.businessId, paymentId: payment.id, providerReference: payment.reference,
        amount: amount.toFixed(2), currency: payment.currency, status: "initializing", reason: input.reason ?? null,
      }).returning();
      if (!refund) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Refund request could not be recorded." });
      return { refund, amount };
    });
    const { refund, amount } = reservation;
    if (!refund) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Refund request could not be recorded." });
    try {
      const result = await createPaystackRefund(secret, {
        transaction: payment.reference, amountKobo: Math.round(amount * 100), customerNote: input.reason,
      });
      const [updated] = await db.update(paymentRefunds).set({
        status: result.status ?? "pending", providerResponse: result as Record<string, unknown>, updatedAt: new Date(),
      }).where(eq(paymentRefunds.id, refund.id)).returning();
      await db.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "payment.refund_requested",
        entityType: "payment_refund", entityId: String(refund.id),
        metadata: { paymentId: payment.id, reference: payment.reference, amount, currency: payment.currency },
      });
      return updated;
    } catch (error) {
      await db.update(paymentRefunds).set({ status: "failed", updatedAt: new Date() }).where(eq(paymentRefunds.id, refund.id));
      throw new TRPCError({ code: "BAD_GATEWAY", message: error instanceof Error ? error.message : "Paystack refund request failed." });
    }
  }),

});