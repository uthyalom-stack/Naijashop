import { describe, expect, it } from "vitest";
import { TRPCError } from "@trpc/server";
import { adminProcedure, router } from "./_core/trpc";
import { hashPassword, verifyPassword } from "./_core/localAuth";

const adminOnly = router({
  inspect: adminProcedure.query(({ ctx }) => ({ id: ctx.user.id, role: ctx.user.role })),
});

function context(role: string) {
  return {
    req: {} as never,
    res: {} as never,
    user: { id: 7, openId: "local_test", name: "Test", email: "test@example.com",
      passwordHash: null, loginMethod: "password", role, createdAt: new Date(),
      updatedAt: new Date(), lastSignedIn: new Date() },
  } as never;
}

describe("platform security boundaries", () => {
  it("allows platform administration only for the explicit admin role", async () => {
    await expect(adminOnly.createCaller(context("user")).inspect())
      .rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
    await expect(adminOnly.createCaller(context("admin")).inspect())
      .resolves.toEqual({ id: 7, role: "admin" });
    await expect(adminOnly.createCaller(context("owner")).inspect())
      .rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
  });

  it("stores passwords as salted scrypt hashes and verifies them safely", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash).toMatch(/^scrypt\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    await expect(verifyPassword("correct horse battery staple", hash)).resolves.toBe(true);
    await expect(verifyPassword("incorrect password", hash)).resolves.toBe(false);
    await expect(verifyPassword("anything", "plaintext-password")).resolves.toBe(false);
  });
});
