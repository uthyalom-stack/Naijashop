import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(customers).values({
      businessId: input.businessId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.created", entityType: "customer", entityId: String(id) });
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return customer;
  }),
});

export const serviceRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(customers).values({
      businessId: input.businessId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.created", entityType: "customer", entityId: String(id) });
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return customer;
  }),
});

export const serviceRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(services).where(eq(services.businessId, input.businessId)).orderBy(services.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180), description: z.string().max(10000).optional(),
    durationMinutes: z.number().int().min(5).max(1440).default(60), price: z.number().finite().nonnegative().max(9999999999),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(customers).values({
      businessId: input.businessId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.created", entityType: "customer", entityId: String(id) });
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return customer;
  }),
});

export const serviceRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(services).where(eq(services.businessId, input.businessId)).orderBy(services.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180), description: z.string().max(10000).optional(),
    durationMinutes: z.number().int().min(5).max(1440).default(60), price: z.number().finite().nonnegative().max(9999999999),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(services).values({
      businessId: input.businessId, name: input.name, description: input.description ?? null,
      durationMinutes: input.durationMinutes, price: input.price.toFixed(2),
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Service could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "service.created", entityType: "service", entityId: String(id) });
    const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
    return service;
  }),
});

export const orderRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(customers).values({
      businessId: input.businessId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.created", entityType: "customer", entityId: String(id) });
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return customer;
  }),
});

export const serviceRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(services).where(eq(services.businessId, input.businessId)).orderBy(services.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180), description: z.string().max(10000).optional(),
    durationMinutes: z.number().int().min(5).max(1440).default(60), price: z.number().finite().nonnegative().max(9999999999),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(services).values({
      businessId: input.businessId, name: input.name, description: input.description ?? null,
      durationMinutes: input.durationMinutes, price: input.price.toFixed(2),
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Service could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "service.created", entityType: "service", entityId: String(id) });
    const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
    return service;
  }),
});

export const orderRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(orders).where(eq(orders.businessId, input.businessId)).orderBy(orders.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), customerId: z.number().int().positive().optional(),
    subtotal: z.number().finite().nonnegative().max(9999999999), deliveryFee: z.number().finite().nonnegative().max(9999999999).default(0),
    channel: z.enum(["dashboard", "storefront", "whatsapp", "instagram", "other"]).default("dashboard"), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(customers).values({
      businessId: input.businessId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.created", entityType: "customer", entityId: String(id) });
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return customer;
  }),
});

export const serviceRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(services).where(eq(services.businessId, input.businessId)).orderBy(services.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180), description: z.string().max(10000).optional(),
    durationMinutes: z.number().int().min(5).max(1440).default(60), price: z.number().finite().nonnegative().max(9999999999),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(services).values({
      businessId: input.businessId, name: input.name, description: input.description ?? null,
      durationMinutes: input.durationMinutes, price: input.price.toFixed(2),
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Service could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "service.created", entityType: "service", entityId: String(id) });
    const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
    return service;
  }),
});

export const orderRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(orders).where(eq(orders.businessId, input.businessId)).orderBy(orders.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), customerId: z.number().int().positive().optional(),
    subtotal: z.number().finite().nonnegative().max(9999999999), deliveryFee: z.number().finite().nonnegative().max(9999999999).default(0),
    channel: z.enum(["dashboard", "storefront", "whatsapp", "instagram", "other"]).default("dashboard"), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    if (input.customerId) {
      const [customer] = await db.select({ id: customers.id }).from(customers)
        .where(and(eq(customers.id, input.customerId), eq(customers.businessId, input.businessId))).limit(1);
      if (!customer) throw new TRPCError({ code: "BAD_REQUEST", message: "Customer does not belong to this business." });
    }
    const subtotal = input.subtotal, deliveryFee = input.deliveryFee, total = subtotal + deliveryFee;
    const orderNumber = `NS-${Date.now().toString(36).toUpperCase()}`;
    const inserted = await db.insert(orders).values({
      businessId: input.businessId, customerId: input.customerId ?? null, orderNumber,
      subtotal: subtotal.toFixed(2), deliveryFee: deliveryFee.toFixed(2), total: total.toFixed(2),
      channel: input.channel, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Order could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "order.created", entityType: "order", entityId: String(id) });
    const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    return order;
  }),
});

export const bookingRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);import { and, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, businessMembers, bookings, customers, orders, products, services } from "../drizzle/schema";
import { getDb } from "./db";
import { protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function assertBusinessAccess(businessId: number, userId: number, write = false) {
  const db = await database();
  const [owned] = await db.select({ id: businesses.id }).from(businesses)
    .where(and(eq(businesses.id, businessId), eq(businesses.ownerUserId, userId))).limit(1);
  if (owned) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  if (write && membership.role === "viewer") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role has read-only access." });
  }
  return db;
}

const businessIdInput = z.object({ businessId: z.number().int().positive() });
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

export const businessRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const owned = await db.select().from(businesses).where(eq(businesses.ownerUserId, ctx.user.id));
    const memberships = await db.select({ business: businesses }).from(businessMembers)
      .innerJoin(businesses, eq(businessMembers.businessId, businesses.id))
      .where(and(eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active")));
    const all = [...owned, ...memberships.map(row => row.business)];
    return [...new Map(all.map(row => [row.id, row])).values()];
  }),
  create: protectedProcedure.input(z.object({
    name: z.string().trim().min(2).max(160), industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, currency: "NGN", timezone: "Africa/Lagos",
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
});

export const productRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0), images: z.array(z.string().url()).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(products).values({
      businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
      description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
      images: input.images, status: input.status,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(id) });
    const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
    return product;
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(customers).values({
      businessId: input.businessId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.created", entityType: "customer", entityId: String(id) });
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return customer;
  }),
});

export const serviceRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(services).where(eq(services.businessId, input.businessId)).orderBy(services.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180), description: z.string().max(10000).optional(),
    durationMinutes: z.number().int().min(5).max(1440).default(60), price: z.number().finite().nonnegative().max(9999999999),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const inserted = await db.insert(services).values({
      businessId: input.businessId, name: input.name, description: input.description ?? null,
      durationMinutes: input.durationMinutes, price: input.price.toFixed(2),
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Service could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "service.created", entityType: "service", entityId: String(id) });
    const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
    return service;
  }),
});

export const orderRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(orders).where(eq(orders.businessId, input.businessId)).orderBy(orders.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), customerId: z.number().int().positive().optional(),
    subtotal: z.number().finite().nonnegative().max(9999999999), deliveryFee: z.number().finite().nonnegative().max(9999999999).default(0),
    channel: z.enum(["dashboard", "storefront", "whatsapp", "instagram", "other"]).default("dashboard"), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    if (input.customerId) {
      const [customer] = await db.select({ id: customers.id }).from(customers)
        .where(and(eq(customers.id, input.customerId), eq(customers.businessId, input.businessId))).limit(1);
      if (!customer) throw new TRPCError({ code: "BAD_REQUEST", message: "Customer does not belong to this business." });
    }
    const subtotal = input.subtotal, deliveryFee = input.deliveryFee, total = subtotal + deliveryFee;
    const orderNumber = `NS-${Date.now().toString(36).toUpperCase()}`;
    const inserted = await db.insert(orders).values({
      businessId: input.businessId, customerId: input.customerId ?? null, orderNumber,
      subtotal: subtotal.toFixed(2), deliveryFee: deliveryFee.toFixed(2), total: total.toFixed(2),
      channel: input.channel, notes: input.notes ?? null,
    }).$returningId();
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Order could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "order.created", entityType: "order", entityId: String(id) });
    const [order] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    return order;
  }),
});

export const bookingRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(bookings).where(eq(bookings.businessId, input.businessId)).orderBy(bookings.startsAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), customerId: z.number().int().positive().optional(),
    serviceId: z.number().int().positive().optional(), startsAt: z.coerce.date(), endsAt: z.coerce.date(), notes: z.string().max(10000).optional(),
  }).refine(value => value.endsAt > value.startsAt, { message: "Booking end must be after its start.", path: ["endsAt"] })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
