import { createHmac, timingSafeEqual } from "node:crypto";
import type { Express, Request, Response } from "express";
import { and, eq } from "drizzle-orm";
import { aiUsage, businesses, communicationAccounts, customerMessages, customers, products } from "../../drizzle/schema";
import { decryptPaymentSecret } from "../payments/paystack";
import { getDb } from "../db";
import { invokeLLM } from "../_core/llm";
import { getBusinessPlan, getBusinessPlanUsage } from "../subscriptions";

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
function digits(value: string) { return value.replace(/\D/g, ""); }


async function sendAutoReply(phoneNumberId: string, token: string, recipient: string, text: string) {
  const version = process.env.WHATSAPP_GRAPH_API_VERSION ?? "v23.0";
  const response = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: recipient, type: "text", text: { preview_url: false, body: text } }),
  });
  const result = await response.json().catch(() => ({})) as { messages?: Array<{ id: string }>; error?: { message?: string } };
  if (!response.ok || !result.messages?.[0]?.id) throw new Error(result.error?.message ?? "WhatsApp auto-reply failed.");
  return result.messages[0].id;
}

async function maybeAutoReply(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, account: typeof communicationAccounts.$inferSelect, recipient: string, question: string) {
  if (!account.whatsappAutoReplyEnabled || !account.whatsappAccessTokenEncrypted || !account.whatsappPhoneNumberId) return;
  const plan = await getBusinessPlan(db, account.businessId);
  if (!plan.whatsappEnabled) return;
  const usage = await getBusinessPlanUsage(db, account.businessId);
  if (usage.aiTokensLast30Days >= plan.aiMonthlyTokenLimit) return;
  const [business] = await db.select({ name: businesses.name, currency: businesses.currency })
    .from(businesses).where(eq(businesses.id, account.businessId)).limit(1);
  const catalogue = await db.select({ name: products.name, price: products.price, stock: products.stockQuantity, description: products.description })
    .from(products).where(and(eq(products.businessId, account.businessId), eq(products.status, "active"))).limit(40);
  const result = await invokeLLM({
    messages: [
      { role: "system", content: "You are the WhatsApp customer-service assistant for a Nigerian small business. Answer only from the supplied business facts. Never invent availability, prices, delivery fees, policies, order statuses or promises. If facts are missing, say the business owner will confirm. Keep replies brief and helpful. Do not ask for passwords, payment card details or sensitive personal information." },
      { role: "user", content: `Business: ${business?.name ?? "This business"}\nCurrency: ${business?.currency ?? "NGN"}\nCatalogue: ${JSON.stringify(catalogue)}\nCustomer message: ${question}` },
    ], maxTokens: 220,
  });
  const answer = (typeof result.choices?.[0]?.message?.content === "string" ? result.choices[0].message.content : "").trim();
  if (!answer) return;
  const messageId = await sendAutoReply(account.whatsappPhoneNumberId, decryptPaymentSecret(account.whatsappAccessTokenEncrypted), recipient, answer.slice(0, 3500));
  await db.insert(customerMessages).values({
    businessId: account.businessId, channel: "whatsapp", direction: "outbound", recipient,
    content: answer.slice(0, 3500), providerMessageId: messageId, status: "sent",
  });
  await db.insert(aiUsage).values({
    businessId: account.businessId, feature: "whatsapp_auto_reply", model: result.model || "configured-default",
    inputTokens: result.usage?.prompt_tokens ?? 0, outputTokens: result.usage?.completion_tokens ?? 0,
    totalTokens: result.usage?.total_tokens ?? 0, units: 1,
  });
}

export function registerWhatsAppWebhook(app: Express) {
  app.get("/api/webhooks/whatsapp", async (req: Request, res: Response) => {
    const mode = req.query["hub.mode"];
    const token = String(req.query["hub.verify_token"] ?? "");
    const challenge = String(req.query["hub.challenge"] ?? "");
    if (mode !== "subscribe" || !token || !challenge) return res.sendStatus(400);
    const db = await getDb();
    if (!db) return res.sendStatus(503);
    const accounts = await db.select({ verifyToken: communicationAccounts.whatsappVerifyTokenEncrypted })
      .from(communicationAccounts).where(eq(communicationAccounts.whatsappEnabled, true));
    let valid = false;
    for (const account of accounts) {
      if (!account.verifyToken) continue;
      try { if (safeEqual(decryptPaymentSecret(account.verifyToken), token)) { valid = true; break; } } catch { /* invalid stored credential */ }
    }
    return valid ? res.status(200).type("text/plain").send(challenge) : res.sendStatus(403);
  });

  app.post("/api/webhooks/whatsapp", async (req: Request, res: Response) => {
    const appSecret = process.env.WHATSAPP_APP_SECRET ?? "";
    const signature = req.header("x-hub-signature-256") ?? "";
    if (!appSecret || !signature.startsWith("sha256=")) return res.sendStatus(401);
    const raw = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      req.on("data", chunk => chunks.push(Buffer.from(chunk)));
      req.on("end", () => resolve(Buffer.concat(chunks)));
      req.on("error", reject);
    }).catch(() => null);
    if (!raw) return res.sendStatus(400);
    const expected = "sha256=" + createHmac("sha256", appSecret).update(raw).digest("hex");
    if (!safeEqual(expected, signature)) return res.sendStatus(401);
    let payload: any;
    try { payload = JSON.parse(raw.toString("utf8")); } catch { return res.sendStatus(400); }
    const db = await getDb();
    if (!db) return res.sendStatus(503);
    try {
      for (const entry of payload.entry ?? []) for (const change of entry.changes ?? []) {
        const value = change.value ?? {};
        const phoneId = String(value.metadata?.phone_number_id ?? "");
        if (!phoneId) continue;
        const [account] = await db.select().from(communicationAccounts).where(and(
          eq(communicationAccounts.whatsappPhoneNumberId, phoneId), eq(communicationAccounts.whatsappEnabled, true),
        )).limit(1);
        if (!account) continue;
        for (const message of value.messages ?? []) {
          const from = String(message.from ?? "");
          const body = String(message.text?.body ?? message.button?.text ?? message.interactive?.button_reply?.title ?? "").trim();
          if (!from || !body) continue;
          const inboundId = String(message.id ?? "");
          if (inboundId) {
            const [duplicate] = await db.select({ id: customerMessages.id }).from(customerMessages)
              .where(eq(customerMessages.providerMessageId, inboundId)).limit(1);
            if (duplicate) continue;
          }
          const businessCustomers = await db.select({ id: customers.id, phone: customers.phone })
            .from(customers).where(eq(customers.businessId, account.businessId));
          const customer = businessCustomers.find(item => item.phone && digits(item.phone).endsWith(digits(from)));
          await db.insert(customerMessages).values({
            businessId: account.businessId, customerId: customer?.id ?? null, channel: "whatsapp",
            direction: "inbound", recipient: from, content: body, providerMessageId: String(message.id ?? "") || null,
            status: "received",
          });
          try { await maybeAutoReply(db, account, from, body); }
          catch (error) { console.error("[WhatsApp auto-reply] Failed:", error instanceof Error ? error.message : "unknown error"); }
        }
        for (const status of value.statuses ?? []) {
          const statusValue = String(status.status ?? "");
          await db.update(customerMessages).set({ status: statusValue === "failed" ? "failed" : statusValue === "read" ? "read" : statusValue === "delivered" ? "delivered" : "sent" })
            .where(eq(customerMessages.providerMessageId, String(status.id ?? "")));
        }
      }
      return res.sendStatus(200);
    } catch (error) {
      console.error("[WhatsApp webhook] Processing failed:", error instanceof Error ? error.message : "unknown error");
      return res.sendStatus(500);
    }
  });
}
