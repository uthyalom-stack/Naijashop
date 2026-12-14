import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./localAuth";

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
