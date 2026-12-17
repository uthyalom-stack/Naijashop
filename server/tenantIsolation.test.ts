import { beforeEach, describe, expect, it, vi } from "vitest";
import { TRPCError } from "@trpc/server";

const { results } = vi.hoisted(() => ({ results: [] as unknown[][] }));
const fakeDb = {
  select: () => {
    const builder = {
      from() { return this; },
      where() { return this; },
      limit() { return Promise.resolve(results.shift() ?? []); },
    };
    return builder;
  },
};
vi.mock("./db", () => ({ getDb: async () => fakeDb }));

import { assertBusinessAccess } from "./platformRouter";

beforeEach(() => { results.length = 0; });

describe("business tenant isolation and module permissions", () => {
  it("does not let a user access a business where they are neither owner nor active member", async () => {
    results.push([{ id: 42, ownerUserId: 7, status: "active" }], []);
    await expect(assertBusinessAccess(42, 99)).rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
  });

  it("does not allow a member of one business to access another business", async () => {
    results.push([{ id: 43, ownerUserId: 7, status: "active" }], []);
    await expect(assertBusinessAccess(43, 99)).rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
  });

  it("keeps viewers read-only unless a specific module override explicitly grants write access", async () => {
    results.push([{ id: 44, ownerUserId: 7, status: "active" }], [{ id: 2, role: "viewer", permissions: {} }]);
    await expect(assertBusinessAccess(44, 99, true, "orders")).rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
    results.push([{ id: 44, ownerUserId: 7, status: "active" }], [{ id: 2, role: "viewer", permissions: { orders: { read: true, write: true } } }]);
    await expect(assertBusinessAccess(44, 99, true, "orders")).resolves.toBe(fakeDb);
  });

  it("enforces per-module read and write restrictions", async () => {
    results.push([{ id: 45, ownerUserId: 7, status: "active" }], [{ id: 3, role: "manager", permissions: { customers: { read: false } } }]);
    await expect(assertBusinessAccess(45, 99, false, "customers")).rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
    results.push([{ id: 45, ownerUserId: 7, status: "active" }], [{ id: 3, role: "manager", permissions: { orders: { write: false } } }]);
    await expect(assertBusinessAccess(45, 99, true, "orders")).rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
  });

  it("allows the actual business owner without requiring a membership row", async () => {
    results.push([{ id: 46, ownerUserId: 99, status: "active" }]);
    await expect(assertBusinessAccess(46, 99, true, "orders")).resolves.toBe(fakeDb);
  });

  it("blocks suspended workspaces before membership checks", async () => {
    results.push([{ id: 47, ownerUserId: 99, status: "suspended" }]);
    await expect(assertBusinessAccess(47, 99)).rejects.toMatchObject({ code: "FORBIDDEN" } satisfies Partial<TRPCError>);
  });
});
