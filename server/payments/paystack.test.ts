import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  decryptPaymentSecret,
  encryptPaymentSecret,
  initializePaystackTransaction,
  verifyPaystackSignature,
} from "./paystack";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Paystack credential and request helpers", () => {
  it("encrypts merchant secrets and rejects modified ciphertext", () => {
    vi.stubEnv("PAYMENT_ENCRYPTION_KEY", "test-encryption-key-with-at-least-32-characters");
    const encrypted = encryptPaymentSecret("sk_test_private_merchant_key");
    expect(encrypted).not.toContain("sk_test_private_merchant_key");
    expect(decryptPaymentSecret(encrypted)).toBe("sk_test_private_merchant_key");
    const parts = encrypted.split(".");
    parts[3] = Buffer.from("tampered").toString("base64url");
    expect(() => decryptPaymentSecret(parts.join("."))).toThrow();
  });

  it("requires a sufficiently strong encryption key", () => {
    vi.stubEnv("PAYMENT_ENCRYPTION_KEY", "short");
    expect(() => encryptPaymentSecret("secret")).toThrow("at least 32 characters");
  });

  it("verifies the exact raw Paystack webhook body with HMAC SHA-512", () => {
    const raw = Buffer.from('{"event":"charge.success","data":{"reference":"ref-1"}}');
    const secret = "merchant-test-secret";
    const signature = createHmac("sha512", secret).update(raw).digest("hex");
    expect(verifyPaystackSignature(raw, signature, secret)).toBe(true);
    expect(verifyPaystackSignature(Buffer.from(raw.toString() + " "), signature, secret)).toBe(false);
    expect(verifyPaystackSignature(raw, "bad-signature", secret)).toBe(false);
  });

  it("initializes a merchant-owned Paystack transaction in kobo", async () => {
    const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      status: true, message: "Authorization URL created",
      data: { authorization_url: "https://checkout.paystack.com/test", access_code: "access", reference: "NS-ref" },
    }), { status: 200, headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", request);
    const result = await initializePaystackTransaction("sk_test_merchant", {
      email: "buyer@example.com", amountKobo: 125050,
      reference: "NS-ref", metadata: { businessId: 9, orderId: 12 },
    });
    expect(result.authorization_url).toBe("https://checkout.paystack.com/test");
    expect(request).toHaveBeenCalledWith("https://api.paystack.co/transaction/initialize", expect.objectContaining({
      method: "POST",
      headers: expect.objectContaining({ authorization: "Bearer sk_test_merchant" }),
    }));
    expect(JSON.parse(request.mock.calls[0][1].body)).toMatchObject({
      email: "buyer@example.com", amount: 125050, currency: "NGN", reference: "NS-ref",
    });
  });
});
