import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

function encryptionKey(): Buffer {
  const configured = process.env.PAYMENT_ENCRYPTION_KEY ?? "";
  if (configured.length < 32) throw new Error("PAYMENT_ENCRYPTION_KEY must contain at least 32 characters.");
  return createHash("sha256").update(configured, "utf8").digest();
}

export function encryptPaymentSecret(secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptPaymentSecret(value: string): string {
  const [version, ivText, tagText, ciphertextText] = value.split(".");
  if (version !== "v1" || !ivText || !tagText || !ciphertextText) throw new Error("Stored payment credential has an unsupported format.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64url"));
  decipher.setAuthTag(Buffer.from(tagText, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextText, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function verifyPaystackSignature(rawBody: Buffer, signature: string, secret: string): boolean {
  if (!/^[a-f0-9]{128}$/i.test(signature)) return false;
  const expected = createHmac("sha512", secret).update(rawBody).digest();
  const supplied = Buffer.from(signature, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

type PaystackEnvelope<T> = { status: boolean; message: string; data: T };
type InitializeData = { authorization_url: string; access_code: string; reference: string };
export type VerifiedTransaction = {
  status: string;
  reference: string;
  amount: number;
  currency: string;
  channel?: string;
  paid_at?: string;
  customer?: { email?: string };
};

async function paystackRequest<T>(path: string, secret: string, body?: Record<string, unknown>): Promise<T> {
  const response = await fetch(`https://api.paystack.co${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      authorization: `Bearer ${secret}`,
      "content-type": "application/json",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json().catch(() => null) as PaystackEnvelope<T> | null;
  if (!response.ok || !payload?.status || !payload.data) {
    throw new Error(payload?.message || `Paystack request failed with status ${response.status}.`);
  }
  return payload.data;
}

export function initializePaystackTransaction(secret: string, input: {
  email: string;
  amountKobo: number;
  reference: string;
  metadata: Record<string, unknown>;
}): Promise<InitializeData> {
  return paystackRequest<InitializeData>("/transaction/initialize", secret, {
    email: input.email,
    amount: input.amountKobo,
    currency: "NGN",
    reference: input.reference,
    metadata: input.metadata,
  });
}

export function verifyPaystackTransaction(secret: string, reference: string): Promise<VerifiedTransaction> {
  return paystackRequest<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`, secret);
}


export type PaystackRefund = { id?: number; status?: string; transaction?: { reference?: string }; amount?: number; currency?: string; };
export function createPaystackRefund(secret: string, input: { transaction: string; amountKobo?: number; customerNote?: string }): Promise<PaystackRefund> {
  return paystackRequest<PaystackRefund>("/refund", secret, {
    transaction: input.transaction,
    ...(input.amountKobo ? { amount: input.amountKobo } : {}),
    ...(input.customerNote ? { customer_note: input.customerNote } : {}),
  });
}
