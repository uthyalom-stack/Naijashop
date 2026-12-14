import type { Express } from "express";
import { and, eq } from "drizzle-orm";
import { getDb } from "../db";
import { auditLogs, orders, paymentAccounts, paymentEvents, payments } from "../../drizzle/schema";
import { decryptPaymentSecret, verifyPaystackSignature, verifyPaystackTransaction } from "./paystack";

type PaystackEventBody = {
  event?: string;
  data?: {
    id?: number | string;
    reference?: string;
    status?: string;
    amount?: number;
    currency?: string;
    channel?: string;
    paid_at?: string;
  };
};

export async function processPaystackWebhook(rawBody: Buffer, signature: string) {
  const db = await getDb();
  if (!db) throw new Error("Payment database is unavailable.");
  let event: PaystackEventBody;
  try { event = JSON.parse(rawBody.toString("utf8")) as PaystackEventBody; }
  catch { throw new Error("Invalid webhook JSON."); }
  const eventType = event.event ?? "";
  const reference = event.data?.reference ?? "";
  if (!eventType || !reference) throw new Error("Webhook event or reference is missing.");

  const [payment] = await db.select().from(payments).where(and(
    eq(payments.reference, reference), eq(payments.provider, "paystack"),
  )).limit(1);
  if (!payment) throw new Error("Payment reference was not found.");
  const [account] = await db.select().from(paymentAccounts).where(and(
    eq(paymentAccounts.businessId, payment.businessId), eq(paymentAccounts.provider, "paystack"),
  )).limit(1);
  if (!account) throw new Error("Merchant payment account was not found.");
  const secret = decryptPaymentSecret(account.encryptedSecret);
  if (!verifyPaystackSignature(rawBody, signature, secret)) throw new Error("Invalid Paystack signature.");

  let verified: Awaited<ReturnType<typeof verifyPaystackTransaction>> | undefined;
  if (eventType === "charge.success") {
    verified = await verifyPaystackTransaction(secret, reference);
    const expectedKobo = Math.round(Number(payment.amount) * 100);
    if (verified.status !== "success" || verified.reference !== reference ||
      verified.amount !== expectedKobo || verified.currency !== payment.currency) {
      throw new Error("Paystack verification did not match the recorded payment.");
    }
  }

  const eventKey = `${reference}:${eventType}:${event.data?.id ?? event.data?.status ?? "event"}`;
  const safePayload = {
    event: eventType,
    reference,
    status: verified?.status ?? event.data?.status ?? null,
    amount: verified?.amount ?? event.data?.amount ?? null,
    currency: verified?.currency ?? event.data?.currency ?? null,
    channel: verified?.channel ?? event.data?.channel ?? null,
    paidAt: verified?.paid_at ?? event.data?.paid_at ?? null,
  };

  return db.transaction(async tx => {
    const [recorded] = await tx.insert(paymentEvents).values({
      businessId: payment.businessId, paymentId: payment.id,
      eventKey, eventType, payload: safePayload,
    }).onConflictDoNothing({ target: paymentEvents.eventKey }).returning({ id: paymentEvents.id });
    if (!recorded) return { received: true, duplicate: true };

    if (eventType === "charge.success" && verified) {
      const paidAt = verified.paid_at ? new Date(verified.paid_at) : new Date();
      await tx.update(payments).set({
        status: "paid", channel: verified.channel ?? null, paidAt, updatedAt: new Date(),
      }).where(and(eq(payments.id, payment.id), eq(payments.status, "pending")));
      await tx.update(orders).set({ paymentStatus: "paid", updatedAt: new Date() }).where(and(
        eq(orders.id, payment.orderId), eq(orders.businessId, payment.businessId),
        eq(orders.paymentStatus, "pending"),
      ));
      await tx.insert(auditLogs).values({
        businessId: payment.businessId, action: "payment.confirmed",
        entityType: "payment", entityId: String(payment.id),
        metadata: { provider: "paystack", reference, amount: payment.amount, currency: payment.currency },
      });
    } else if (eventType === "charge.failed") {
      await tx.update(payments).set({ status: "failed", updatedAt: new Date() })
        .where(and(eq(payments.id, payment.id), eq(payments.status, "pending")));
      await tx.update(orders).set({ paymentStatus: "failed", updatedAt: new Date() }).where(and(
        eq(orders.id, payment.orderId), eq(orders.businessId, payment.businessId),
        eq(orders.paymentStatus, "pending"),
      ));
    }
    return { received: true, duplicate: false };
  });
}

export function registerPaystackWebhook(app: Express) {
  app.post("/api/webhooks/paystack", (awaitRawBody()), async (req, res) => {
    const rawBody = req.body;
    const signature = req.header("x-paystack-signature") ?? "";
    if (!Buffer.isBuffer(rawBody) || !signature) {
      res.status(400).json({ error: "Invalid webhook request." });
      return;
    }
    try {
      const result = await processPaystackWebhook(rawBody, signature);
      res.status(200).json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Webhook processing failed.";
      const status = message === "Invalid Paystack signature." ? 401 :
        message === "Payment reference was not found." ? 404 : 503;
      console.error("[Paystack webhook]", message);
      res.status(status).json({ error: status === 401 || status === 404 ? message : "Webhook could not be processed. Paystack may retry." });
    }
  });
}

function awaitRawBody() {
  // Must be mounted before express.json() so the signature is checked against the exact bytes Paystack sent.
  const { raw } = require("express") as typeof import("express");
  return raw({ type: "application/json", limit: "1mb" });
}
