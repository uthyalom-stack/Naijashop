import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword, verifyTotp } from "./localAuth";

describe("self-hosted password authentication", () => {
  it("stores a salted scrypt hash and verifies the original password", async () => {
    const password = "correct-horse-battery-staple-2026";
    const hash = await hashPassword(password);
    expect(hash).toMatch(/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    expect(hash).not.toContain(password);
    await expect(verifyPassword(password, hash)).resolves.toBe(true);
    await expect(verifyPassword("wrong-password", hash)).resolves.toBe(false);
  });

  it("rejects malformed or unsupported password hashes", async () => {
    await expect(verifyPassword("some-password", "bcrypt$not-a-valid-hash")).resolves.toBe(false);
  });
});

describe("authenticator-based multi-factor authentication", () => {
  it("accepts the current RFC 6238 six-digit time-based code", () => {
    const secret = "JBSWY3DPEHPK3PXP";
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let bits = 0, buffer = 0; const bytes: number[] = [];
    for (const char of secret) {
      buffer = (buffer << 5) | alphabet.indexOf(char); bits += 5;
      if (bits >= 8) { bytes.push((buffer >>> (bits - 8)) & 255); bits -= 8; }
    }
    const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const digest = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
    const offset = digest[digest.length - 1] & 15;
    const binary = ((digest[offset] & 127) << 24) | ((digest[offset + 1] & 255) << 16) | ((digest[offset + 2] & 255) << 8) | (digest[offset + 3] & 255);
    const code = String(binary % 1_000_000).padStart(6, "0");
    expect(verifyTotp(secret, code)).toBe(true);
    expect(verifyTotp(secret, "000000")).toBe(false);
    expect(verifyTotp(secret, "12345")).toBe(false);
  });
});
