import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { communicationAccounts, customerMessages, customers } from "../drizzle/schema";
import { assertBusinessAccess } from "./platformRouter";
import { decryptPaymentSecret, encryptPaymentSecret } from "./payments/paystack";
import { getBusinessPlan } from "./subscriptions";
import { protectedProcedure, router } from "./_core/trpc";

async function sendEmail(input: { to: string; subject: string; text: string }) {
  const key = process.env.RESEND_API_KEY ?? "";
  const from = process.env.RESEND_FROM_EMAIL ?? "";
  if (!key || !from) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Email sending is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL on the server." });
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ from, to: [input.to], subject: input.subject, text: input.text }),
  });
  const data = await response.json().catch(() => ({})) as { id?: string; message?: string };
  if (!response.ok || !data.id) throw new Error(data.message ?? "Email provider rejected the message.");
  return data.id;
}

async function sendWhatsApp(input: { phoneNumberId: string; token: string; to: string; text: string }) {
  const version = process.env.WHATSAPP_GRAPH_API_VERSION ?? "v23.0";
  const response = await fetch(`https://graph.facebook.com/${version}/${input.phoneNumberId}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${input.token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: input.to.replace(/[^0-9]/g, ""), type: "text", text: { preview_url: false, body: input.text } }),
  });
  const data = await response.json().catch(() => ({})) as { messages?: Array<{ id: string }>; error?: { message?: string } };
  if (!response.ok || !data.messages?.[0]?.id) throw new Error(data.error?.message ?? "WhatsApp rejected the message.");
  return data.messages[0].id;
}

export const communicationsRouter = router({
  settings: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "communications");
    const [account] = await db.select({
      whatsappPhoneNumberId: communicationAccounts.whatsappPhoneNumberId,
      whatsappBusinessAccountId: communicationAccounts.whatsappBusinessAccountId,
      whatsappEnabled: communicationAccounts.whatsappEnabled,
      whatsappAutoReplyEnabled: communicationAccounts.whatsappAutoReplyEnabled,
    }).from(communicationAccounts).where(eq(communicationAccounts.businessId, input.businessId)).limit(1);
    return { whatsappConfigured: Boolean(account?.whatsappPhoneNumberId && account?.whatsappEnabled), ...account, emailConfigured: Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL) };
  }),

  configureWhatsApp: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), phoneNumberId: z.string().trim().min(5).max(100),
    businessAccountId: z.string().trim().min(5).max(100), accessToken: z.string().trim().min(20).max(5000),
    verifyToken: z.string().trim().min(16).max(200),
    autoReplyEnabled: z.boolean().default(false),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "communications");
    const plan = await getBusinessPlan(db, input.businessId);
    if (!plan.whatsappEnabled) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "WhatsApp automation is not included in this business's current plan. Upgrade or enable the WhatsApp add-on first." });
    let accessToken: string, verifyToken: string;
    try { accessToken = encryptPaymentSecret(input.accessToken); verifyToken = encryptPaymentSecret(input.verifyToken); }
    catch { throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Set PAYMENT_ENCRYPTION_KEY on the server before saving WhatsApp credentials." }); }
    await db.insert(communicationAccounts).values({
      businessId: input.businessId, whatsappPhoneNumberId: input.phoneNumberId,
      whatsappBusinessAccountId: input.businessAccountId, whatsappAccessTokenEncrypted: accessToken,
      whatsappVerifyTokenEncrypted: verifyToken, whatsappEnabled: true, whatsappAutoReplyEnabled: input.autoReplyEnabled,
    }).onConflictDoUpdate({
      target: communicationAccounts.businessId,
      set: { whatsappPhoneNumberId: input.phoneNumberId, whatsappBusinessAccountId: input.businessAccountId,
        whatsappAccessTokenEncrypted: accessToken, whatsappVerifyTokenEncrypted: verifyToken,
        whatsappEnabled: true, whatsappAutoReplyEnabled: input.autoReplyEnabled, updatedAt: new Date() },
    });
    return { success: true };
  }),

  disconnectWhatsApp: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "communications");
    await db.update(communicationAccounts).set({
      whatsappEnabled: false, whatsappAutoReplyEnabled: false, whatsappAccessTokenEncrypted: null, whatsappVerifyTokenEncrypted: null, updatedAt: new Date(),
    }).where(eq(communicationAccounts.businessId, input.businessId));
    return { success: true };
  }),

  send: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), customerId: z.number().int().positive(),
    channel: z.enum(["email", "whatsapp"]), subject: z.string().trim().max(240).optional(),
    message: z.string().trim().min(1).max(4000),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "communications");
    const [customer] = await db.select().from(customers).where(and(
      eq(customers.id, input.customerId), eq(customers.businessId, input.businessId),
    )).limit(1);
    if (!customer) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found." });
    const recipient = input.channel === "email" ? customer.email : customer.phone;
    if (!recipient) throw new TRPCError({ code: "BAD_REQUEST", message: `This customer has no saved ${input.channel === "email" ? "email address" : "phone number"}.` });
    const [record] = await db.insert(customerMessages).values({
      businessId: input.businessId, customerId: customer.id, channel: input.channel,
      direction: "outbound", recipient, subject: input.channel === "email" ? input.subject ?? "A message from your business" : null,
      content: input.message, status: "sending",
    }).returning();
    try {
      let providerMessageId: string;
      if (input.channel === "email") providerMessageId = await sendEmail({ to: recipient, subject: input.subject ?? "A message from your business", text: input.message });
      else {
        const plan = await getBusinessPlan(db, input.businessId);
        if (!plan.whatsappEnabled) throw new Error("WhatsApp is not enabled on the current plan.");
        const [account] = await db.select().from(communicationAccounts).where(and(
          eq(communicationAccounts.businessId, input.businessId), eq(communicationAccounts.whatsappEnabled, true),
        )).limit(1);
        if (!account?.whatsappPhoneNumberId || !account.whatsappAccessTokenEncrypted) throw new Error("Connect the WhatsApp Business Cloud API first.");
        providerMessageId = await sendWhatsApp({
          phoneNumberId: account.whatsappPhoneNumberId, token: decryptPaymentSecret(account.whatsappAccessTokenEncrypted),
          to: recipient, text: input.message,
        });
      }
      const [sent] = await db.update(customerMessages).set({ status: "sent", providerMessageId }).where(eq(customerMessages.id, record.id)).returning();
      return sent;
    } catch (error) {
      await db.update(customerMessages).set({ status: "failed", error: error instanceof Error ? error.message : "Delivery failed." }).where(eq(customerMessages.id, record.id));
      throw new TRPCError({ code: "BAD_GATEWAY", message: error instanceof Error ? error.message : "Message could not be sent." });
    }
  }),

  history: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), customerId: z.number().int().positive().optional() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "communications");
    return db.select().from(customerMessages).where(and(
      eq(customerMessages.businessId, input.businessId),
      ...(input.customerId ? [eq(customerMessages.customerId, input.customerId)] : []),
    )).orderBy(desc(customerMessages.createdAt)).limit(100);
  }),
});
