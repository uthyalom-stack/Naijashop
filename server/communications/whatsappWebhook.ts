import { createHmac, timingSafeEqual } from "node:crypto";
import type { Express, Request, Response } from "express";
import { and, eq } from "drizzle-orm";
import { communicationAccounts, customerMessages, customers } from "../../drizzle/schema";
import { decryptPaymentSecret } from "../payments/paystack";
import { getDb } from "../db";

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left), b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}
function digits(value: string) { return value.replace(/\D/g, ""); }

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
          const businessCustomers = await db.select({ id: customers.id, phone: customers.phone })
            .from(customers).where(eq(customers.businessId, account.businessId));
          const customer = businessCustomers.find(item => item.phone && digits(item.phone).endsWith(digits(from)));
          await db.insert(customerMessages).values({
            businessId: account.businessId, customerId: customer?.id ?? null, channel: "whatsapp",
            direction: "inbound", recipient: from, content: body, providerMessageId: String(message.id ?? "") || null,
            status: "received",
          });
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
