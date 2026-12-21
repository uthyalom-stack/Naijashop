import { and, count, desc, eq, gte, gt, ilike, inArray, lt, lte, ne, sql } from "drizzle-orm";
import { createHash, randomBytes } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { aiUsage, auditLogs, businesses, businessMembers, businessInvitations, bookings, businessStaff, customers, inventoryTransactions, onboardingRequests, onboardingDrafts, orderItems, orders, products, services, subscriptionPlans, subscriptions, subscriptionRequests, users, payments, supportTickets, mediaAssets, notifications } from "../drizzle/schema";
import { getDb } from "./db";
import { storageDelete, storageGetSignedUrl, storagePutPrivate, storagePutPublic } from "./storage";
import { buildOrderLineSnapshots } from "./orderLineItems";
import { assertActiveIndustry } from "./industryRouter";
import { ensureFreeSubscription, getBusinessPlan } from "./subscriptions";
import { adminProcedure, protectedProcedure, router } from "./_core/trpc";

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

export const BUSINESS_ROLES = ["admin", "manager", "staff", "viewer"] as const;
export type BusinessRole = typeof BUSINESS_ROLES[number];
export function canWriteBusinessRole(role: string): boolean { return role === "admin" || role === "manager" || role === "staff"; }
export function canManageBusinessTeam(role: string): boolean { return role === "admin" || role === "manager"; }

export async function assertBusinessAccess(businessId: number, userId: number, write = false, module?: string) {
  const db = await database();
  const [business] = await db.select({ id: businesses.id, ownerUserId: businesses.ownerUserId, status: businesses.status })
    .from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
  if (business.status !== "active") {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business workspace is currently unavailable. Contact platform support." });
  }
  if (business.ownerUserId === userId) return db;
  const [membership] = await db.select({ id: businessMembers.id, role: businessMembers.role, permissions: businessMembers.permissions }).from(businessMembers)
    .where(and(eq(businessMembers.businessId, businessId), eq(businessMembers.userId, userId), eq(businessMembers.status, "active"))).limit(1);
  if (!membership) throw new TRPCError({ code: "FORBIDDEN", message: "You do not have access to this business." });
  const override = module ? membership.permissions?.[module] : undefined;
  if (override?.read === false) throw new TRPCError({ code: "FORBIDDEN", message: "This team member does not have permission to view this module." });
  if (write && override?.write !== true && (override?.write === false || !canWriteBusinessRole(membership.role))) {
    throw new TRPCError({ code: "FORBIDDEN", message: "This business role does not have permission to make changes in this module." });
  }
  return db;
}


async function notifyWorkspace(database: Awaited<ReturnType<typeof getDb>>, businessId: number, actorUserId: number, title: string, body: string, href: string) {
  if (!database) return;
  const [business] = await database.select({ ownerUserId: businesses.ownerUserId }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  const members = await database.select({ userId: businessMembers.userId }).from(businessMembers).where(and(
    eq(businessMembers.businessId, businessId), eq(businessMembers.status, "active"),
  ));
  const recipients = [...new Set([business?.ownerUserId, ...members.map(item => item.userId)].filter((id): id is number => typeof id === "number" && id !== actorUserId))];
  if (!recipients.length) return;
  await database.insert(notifications).values(recipients.map(userId => ({ businessId, userId, title, body, href })));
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
    description: z.string().trim().max(2000).optional().nullable(),
    operatingInfo: z.record(z.string(), z.unknown()).optional(),
    serviceLocations: z.array(z.object({
      name: z.string().trim().min(1).max(80), address: z.string().trim().min(3).max(255),
      city: z.string().trim().max(120).optional(), state: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(32).optional(), active: z.boolean().default(true),
    })).max(20).optional(),
    contactEmail: z.string().trim().email().max(320).optional(),
    phone: z.string().trim().max(32).optional(), address: z.string().trim().max(255).optional(),
    city: z.string().trim().max(120).optional(), state: z.string().trim().max(120).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    await assertActiveIndustry(db, input.industryId, input.businessType);
    const slug = `${slugify(input.name) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id, name: input.name, slug, industryId: input.industryId,
      businessType: input.businessType ?? null, description: input.description ?? null,
      operatingInfo: input.operatingInfo ?? {}, serviceLocations: input.serviceLocations ?? [],
      contactEmail: input.contactEmail ?? ctx.user.email ?? null,
      phone: input.phone ?? null, address: input.address ?? null, city: input.city ?? null, state: input.state ?? null,
      currency: "NGN", timezone: "Africa/Lagos", onboardingCompletedAt: null,
    }).returning({ id: businesses.id });
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Business could not be created." });
    await ensureFreeSubscription(db, id);
    await db.insert(auditLogs).values({ businessId: id, actorUserId: ctx.user.id, action: "business.created", entityType: "business", entityId: String(id) });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return business;
  }),
  update: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    name: z.string().trim().min(2).max(160),
    businessType: z.string().trim().max(120).optional().nullable(),
    description: z.string().trim().max(2000).optional().nullable(),
    operatingInfo: z.record(z.string(), z.unknown()).optional(),
    serviceLocations: z.array(z.object({
      name: z.string().trim().min(1).max(80), address: z.string().trim().min(3).max(255),
      city: z.string().trim().max(120).optional(), state: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(32).optional(), active: z.boolean().default(true),
    })).max(20).optional(),
    contactEmail: z.string().trim().email().max(320).optional().nullable(),
    phone: z.string().trim().max(32).optional().nullable(),
    address: z.string().trim().max(255).optional().nullable(),
    city: z.string().trim().max(120).optional().nullable(),
    state: z.string().trim().max(120).optional().nullable(),
    timezone: z.string().trim().min(2).max(64),
    currency: z.literal("NGN"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "settings");
    try { new Intl.DateTimeFormat("en-US", { timeZone: input.timezone }).format(new Date()); }
    catch { throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a valid IANA timezone." }); }
    const [updated] = await db.update(businesses).set({
      name: input.name, businessType: input.businessType?.trim() || null,
      ...(input.description !== undefined ? { description: input.description?.trim() || null } : {}),
      ...(input.operatingInfo !== undefined ? { operatingInfo: input.operatingInfo } : {}),
      ...(input.serviceLocations !== undefined ? { serviceLocations: input.serviceLocations } : {}),
      contactEmail: input.contactEmail?.trim() || null, phone: input.phone?.trim() || null,
      address: input.address?.trim() || null, city: input.city?.trim() || null, state: input.state?.trim() || null,
      timezone: input.timezone, currency: input.currency, updatedAt: new Date(),
    }).where(eq(businesses.id, input.businessId)).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "business.profile_updated", entityType: "business", entityId: String(input.businessId),
      metadata: { name: updated.name, businessType: updated.businessType, timezone: updated.timezone, currency: updated.currency },
    });
    return updated;
  }),
});

export const productRouter = router({
  uploadImage: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    fileName: z.string().trim().min(1).max(180),
    contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
    dataBase64: z.string().min(1).max(7_000_000),
  })).mutation(async ({ ctx, input }) => {
    await assertBusinessAccess(input.businessId, ctx.user.id, true, "products");
    const encoded = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
    const data = Buffer.from(encoded, "base64");
    if (!data.length || data.length > 5 * 1024 * 1024) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Product images must be smaller than 5 MB." });
    }
    const signatures: Record<string, (bytes: Buffer) => boolean> = {
      "image/jpeg": bytes => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
      "image/png": bytes => bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      "image/webp": bytes => bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
      "image/avif": bytes => bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp" && /avif|avis/.test(bytes.toString("ascii", 8, 16)),
    };
    if (!signatures[input.contentType](data)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "The uploaded file does not match its declared image format." });
    }
    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" } as const)[input.contentType];
    try {
      const uploaded = await storagePutPublic(
        `businesses/${input.businessId}/products/${crypto.randomUUID()}.${extension}`,
        data,
        input.contentType,
      );
      return { url: uploaded.url, key: uploaded.key };
    } catch (error) {
      throw new TRPCError({
        code: "SERVICE_UNAVAILABLE",
        message: error instanceof Error && error.message.includes("R2 is not configured")
          ? "Image storage is not configured yet. Add the Cloudflare R2 credentials before uploading product images."
          : "The image could not be uploaded. Check storage configuration and try again.",
      });
    }
  }),
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "products");
    return db.select().from(products).where(eq(products.businessId, input.businessId)).orderBy(products.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional(), category: z.string().trim().max(120).optional(),
    description: z.string().max(10000).optional(), price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000).default(0),
    weightGrams: z.number().int().min(100).max(2000).refine(value => value % 50 === 0, "Weight must be between 100g and 2,000g in 50g increments.").default(500),
    options: z.array(z.object({
      name: z.string().trim().min(1).max(40),
      values: z.array(z.string().trim().min(1).max(60)).min(1).max(30),
    })).max(10).default([]).superRefine((groups, ctx) => {
      const names = groups.map(group => group.name.toLowerCase());
      if (new Set(names).size !== names.length) ctx.addIssue({ code: "custom", message: "Option group names must be unique." });
      groups.forEach((group, index) => {
        const values = group.values.map(value => value.toLowerCase());
        if (new Set(values).size !== values.length) ctx.addIssue({ code: "custom", message: "Option values must be unique.", path: [index, "values"] });
      });
    }),
    images: z.array(z.string().url().refine(value => value.startsWith("https://") || value.startsWith("http://"), "Images must use HTTP or HTTPS URLs.")).max(12).default([]),
    status: z.enum(["draft", "active", "archived"]).default("active"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "products");
    const plan = await getBusinessPlan(db, input.businessId);
    const product = await db.transaction(async tx => {
      // Serialize catalogue writes per business so simultaneous creates cannot bypass plan limits.
      await tx.select({ id: businesses.id }).from(businesses)
        .where(eq(businesses.id, input.businessId)).for("update");
      if (input.status === "active") {
        const [productCount] = await tx.select({ value: count() }).from(products).where(and(
          eq(products.businessId, input.businessId), eq(products.status, "active"),
        ));
        if ((productCount?.value ?? 0) >= plan.productLimit) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The " + plan.name + " plan allows up to " + plan.productLimit.toLocaleString("en-NG") + " active products. Request a plan change to add more." });
        }
      }
      const [inserted] = await tx.insert(products).values({
        businessId: input.businessId, name: input.name, sku: input.sku ?? null, category: input.category ?? null,
        description: input.description ?? null, price: input.price.toFixed(2), stockQuantity: input.stockQuantity,
        weightGrams: input.weightGrams, options: input.options, images: input.images, status: input.status,
      }).returning();
      if (!inserted) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created." });
      await tx.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "product.created", entityType: "product", entityId: String(inserted.id) });
      return inserted;
    });
    return product;
  }),
  update: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    productId: z.number().int().positive(),
    name: z.string().trim().min(1).max(180),
    sku: z.string().trim().max(80).optional().nullable(),
    category: z.string().trim().max(120).optional().nullable(),
    description: z.string().max(10000).optional().nullable(),
    price: z.number().finite().nonnegative().max(9999999999),
    stockQuantity: z.number().int().min(0).max(100000000),
    weightGrams: z.number().int().min(100).max(2000).refine(value => value % 50 === 0, "Weight must be between 100g and 2,000g in 50g increments."),
    options: z.array(z.object({
      name: z.string().trim().min(1).max(40),
      values: z.array(z.string().trim().min(1).max(60)).min(1).max(30),
    })).max(10).superRefine((groups, ctx) => {
      const names = groups.map(group => group.name.toLowerCase());
      if (new Set(names).size !== names.length) ctx.addIssue({ code: "custom", message: "Option group names must be unique." });
      groups.forEach((group, index) => {
        const values = group.values.map(value => value.toLowerCase());
        if (new Set(values).size !== values.length) ctx.addIssue({ code: "custom", message: "Option values must be unique.", path: [index, "values"] });
      });
    }),
    images: z.array(z.string().url().refine(value => value.startsWith("https://") || value.startsWith("http://"), "Images must use HTTP or HTTPS URLs.")).max(12),
    status: z.enum(["draft", "active", "archived"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "products");
    const [existing] = await db.select({ id: products.id }).from(products).where(and(
      eq(products.id, input.productId), eq(products.businessId, input.businessId),
    )).limit(1);
    if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found in this business." });
    const plan = await getBusinessPlan(db, input.businessId);
    const updated = await db.transaction(async tx => {
      // Lock the row so concurrent edits cannot overwrite a newer stock quantity.
      const [before] = await tx.select().from(products).where(and(
        eq(products.id, input.productId), eq(products.businessId, input.businessId),
      )).limit(1).for("update");
      if (!before) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found in this business." });
      if (input.status === "active" && before.status !== "active") {
        await tx.select({ id: businesses.id }).from(businesses)
          .where(eq(businesses.id, input.businessId)).for("update");
        const [activeCount] = await tx.select({ value: count() }).from(products).where(and(
          eq(products.businessId, input.businessId), eq(products.status, "active"),
        ));
        if ((activeCount?.value ?? 0) >= plan.productLimit) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The " + plan.name + " plan allows up to " + plan.productLimit.toLocaleString("en-NG") + " active products." });
        }
      }
      const [saved] = await tx.update(products).set({
        name: input.name, sku: input.sku?.trim() || null, category: input.category?.trim() || null,
        description: input.description ?? null, price: input.price.toFixed(2),
        stockQuantity: input.stockQuantity, weightGrams: input.weightGrams,
        options: input.options, images: input.images, status: input.status, updatedAt: new Date(),
      }).where(and(eq(products.id, input.productId), eq(products.businessId, input.businessId))).returning();
      if (!saved) throw new TRPCError({ code: "NOT_FOUND", message: "Product could not be updated." });
      const stockDelta = saved.stockQuantity - before.stockQuantity;
      if (stockDelta !== 0) {
        await tx.insert(inventoryTransactions).values({
          businessId: input.businessId, productId: saved.id, actorUserId: ctx.user.id,
          productName: saved.name, type: "adjustment", quantityChange: stockDelta,
          quantityBefore: before.stockQuantity, quantityAfter: saved.stockQuantity,
          note: "Stock quantity changed while editing the product.",
        });
      }
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "product.updated", entityType: "product", entityId: String(input.productId),
        metadata: { status: saved.status, price: saved.price, stockQuantity: saved.stockQuantity, stockDelta },
      });
      return saved;
    });
    return updated;
  }),
  remove: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    productId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "products");
    return db.transaction(async tx => {
      const [product] = await tx.select().from(products).where(and(
        eq(products.id, input.productId), eq(products.businessId, input.businessId),
      )).limit(1).for("update");
      if (!product) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found in this business." });
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "product.deleted",
        entityType: "product", entityId: String(input.productId),
        metadata: { name: product.name, sku: product.sku, stockQuantity: product.stockQuantity },
      });
      await tx.delete(products).where(and(
        eq(products.id, input.productId), eq(products.businessId, input.businessId),
      ));
      return { success: true as const };
    });
  }),

  archive: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    productId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "products");
    return db.transaction(async tx => {
      const [product] = await tx.select().from(products).where(and(
        eq(products.id, input.productId), eq(products.businessId, input.businessId),
      )).limit(1).for("update");
      if (!product) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found in this business." });
      if (product.status === "archived") return product;
      const [archived] = await tx.update(products).set({ status: "archived", updatedAt: new Date() })
        .where(and(eq(products.id, input.productId), eq(products.businessId, input.businessId))).returning();
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "product.archived",
        entityType: "product", entityId: String(input.productId),
        metadata: { previousStatus: product.status },
      });
      return archived;
    });
  }),
});

export const categoryRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "products");
    const rows = await db.selectDistinct({ name: products.category }).from(products)
      .where(eq(products.businessId, input.businessId)).orderBy(products.category);
    return rows.map(row => row.name).filter((name): name is string => Boolean(name?.trim()));
  }),
  rename: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    currentName: z.string().trim().min(1).max(120),
    newName: z.string().trim().min(1).max(120),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "products");
    if (input.currentName.toLowerCase() === input.newName.toLowerCase()) return { success: true as const, updated: 0 };
    return db.transaction(async tx => {
      const [existing] = await tx.select({ id: products.id }).from(products).where(and(
        eq(products.businessId, input.businessId), eq(products.category, input.newName),
      )).limit(1);
      if (existing) throw new TRPCError({ code: "CONFLICT", message: "A category with that name already exists." });
      const changed = await tx.update(products).set({ category: input.newName, updatedAt: new Date() }).where(and(
        eq(products.businessId, input.businessId), eq(products.category, input.currentName),
      )).returning({ id: products.id });
      if (!changed.length) throw new TRPCError({ code: "NOT_FOUND", message: "Category not found." });
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "category.renamed",
        entityType: "product_category", entityId: input.currentName,
        metadata: { newName: input.newName, affectedProducts: changed.length },
      });
      return { success: true as const, updated: changed.length };
    });
  }),
  remove: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    name: z.string().trim().min(1).max(120),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "products");
    return db.transaction(async tx => {
      const changed = await tx.update(products).set({ category: null, updatedAt: new Date() }).where(and(
        eq(products.businessId, input.businessId), eq(products.category, input.name),
      )).returning({ id: products.id });
      if (!changed.length) throw new TRPCError({ code: "NOT_FOUND", message: "Category not found." });
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "category.removed",
        entityType: "product_category", entityId: input.name,
        metadata: { affectedProducts: changed.length },
      });
      return { success: true as const, updated: changed.length };
    });
  }),
});

export const customerRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "customers");
    return db.select().from(customers).where(eq(customers.businessId, input.businessId)).orderBy(customers.createdAt);
  }),
  update: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), customerId: z.number().int().positive(),
    name: z.string().trim().min(1).max(160), email: z.string().trim().email().max(320).nullable().optional(),
    phone: z.string().trim().max(32).nullable().optional(), notes: z.string().max(10000).nullable().optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "customers");
    const [updated] = await db.update(customers).set({
      name: input.name, ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.notes !== undefined ? { notes: input.notes } : {}), updatedAt: new Date(),
    }).where(and(eq(customers.id, input.customerId), eq(customers.businessId, input.businessId))).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found in this business." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.updated", entityType: "customer", entityId: String(updated.id) });
    return updated;
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320).optional(), phone: z.string().trim().max(32).optional(), notes: z.string().max(10000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "customers");
    const inserted = await db.insert(customers).values({
      businessId: input.businessId, name: input.name, email: input.email ?? null, phone: input.phone ?? null, notes: input.notes ?? null,
    }).returning({ id: customers.id });
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "customer.created", entityType: "customer", entityId: String(id) });
    const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return customer;
  }),
});

export const serviceRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "bookings");
    return db.select().from(services).where(eq(services.businessId, input.businessId)).orderBy(services.createdAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), name: z.string().trim().min(1).max(180), description: z.string().max(10000).optional(),
    durationMinutes: z.number().int().min(5).max(1440).default(60), price: z.number().finite().nonnegative().max(9999999999),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "bookings");
    const inserted = await db.insert(services).values({
      businessId: input.businessId, name: input.name, description: input.description ?? null,
      durationMinutes: input.durationMinutes, price: input.price.toFixed(2),
    }).returning({ id: services.id });
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Service could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "service.created", entityType: "service", entityId: String(id) });
    const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
    return service;
  }),
  update: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), serviceId: z.number().int().positive(),
    name: z.string().trim().min(1).max(180), description: z.string().max(10000).nullable().optional(),
    durationMinutes: z.number().int().min(5).max(1440), price: z.number().finite().nonnegative().max(9999999999),
    active: z.boolean(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "bookings");
    const [updated] = await db.update(services).set({
      name: input.name, description: input.description ?? null, durationMinutes: input.durationMinutes,
      price: input.price.toFixed(2), active: input.active, updatedAt: new Date(),
    }).where(and(eq(services.id, input.serviceId), eq(services.businessId, input.businessId))).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Service not found in this business." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "service.updated", entityType: "service", entityId: String(updated.id) });
    return updated;
  }),
});

export const orderRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "orders");
    const rows = await db.select().from(orders)
      .where(eq(orders.businessId, input.businessId)).orderBy(desc(orders.createdAt));
    if (!rows.length) return [];
    const lines = await db.select().from(orderItems)
      .where(inArray(orderItems.orderId, rows.map(order => order.id)))
      .orderBy(orderItems.id);
    const byOrder = new Map<number, typeof lines>();
    for (const line of lines) {
      const current = byOrder.get(line.orderId) ?? [];
      current.push(line);
      byOrder.set(line.orderId, current);
    }
    return rows.map(order => ({ ...order, items: byOrder.get(order.id) ?? [] }));
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    customerId: z.number().int().positive().optional(),
    items: z.array(z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(100000),
      options: z.record(z.string().trim().min(1).max(40), z.string().trim().min(1).max(60)).optional(),
    })).min(1).max(100),
    deliveryFee: z.number().finite().nonnegative().max(9999999999).default(0),
    channel: z.enum(["dashboard", "storefront", "whatsapp", "instagram", "other"]).default("dashboard"),
    notes: z.string().max(10000).optional(),
  }).superRefine((value, ctx) => {
    const keys = value.items.map(item => item.productId + ":" + JSON.stringify(Object.entries(item.options ?? {}).sort(([a], [b]) => a.localeCompare(b))));
    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({ code: "custom", message: "Add each product option combination once and change its quantity instead of duplicating it.", path: ["items"] });
    }
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "orders");
    if (input.customerId) {
      const [customer] = await db.select({ id: customers.id }).from(customers)
        .where(and(eq(customers.id, input.customerId), eq(customers.businessId, input.businessId))).limit(1);
      if (!customer) throw new TRPCError({ code: "BAD_REQUEST", message: "Customer does not belong to this business." });
    }

    const orderNumber = `NS-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const deliveryFeeCents = Math.round(input.deliveryFee * 100);
    const createdId = await db.transaction(async tx => {
      const uniqueProductIds = [...new Set(input.items.map(item => item.productId))];
      const productRows = await tx.select({
        id: products.id, name: products.name, sku: products.sku, price: products.price, status: products.status, weightGrams: products.weightGrams, options: products.options,
      }).from(products).where(and(
        eq(products.businessId, input.businessId),
        inArray(products.id, uniqueProductIds),
      ));
      if (productRows.length !== uniqueProductIds.length) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "One or more selected products do not belong to this business or no longer exist." });
      }
      let snapshots: ReturnType<typeof buildOrderLineSnapshots>["items"];
      let subtotal: string;
      try {
        const calculated = buildOrderLineSnapshots(productRows, input.items);
        snapshots = calculated.items;
        subtotal = calculated.subtotal;
      } catch (error) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error instanceof Error ? error.message : "Order items are invalid.",
        });
      }
      const subtotalCents = Math.round(Number(subtotal) * 100);
      const totalCents = subtotalCents + deliveryFeeCents;
      if (!Number.isSafeInteger(totalCents)) throw new TRPCError({ code: "BAD_REQUEST", message: "The order total is too large." });
      const [inserted] = await tx.insert(orders).values({
        businessId: input.businessId, customerId: input.customerId ?? null, orderNumber,
        subtotal,
        deliveryFee: (deliveryFeeCents / 100).toFixed(2),
        total: (totalCents / 100).toFixed(2),
        channel: input.channel, notes: input.notes ?? null,
      }).returning({ id: orders.id });
      if (!inserted) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Order could not be created." });
      await tx.insert(orderItems).values(snapshots.map(item => ({ ...item, orderId: inserted.id })));
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "order.created", entityType: "order", entityId: String(inserted.id),
        metadata: { lineItemCount: snapshots.length, subtotal: (subtotalCents / 100).toFixed(2) },
      });
      return inserted.id;
    });
    const [order] = await db.select().from(orders).where(eq(orders.id, createdId)).limit(1);
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, createdId)).orderBy(orderItems.id);
    await notifyWorkspace(db, input.businessId, ctx.user.id, "New order created", `${orderNumber} has been added to your orders.`, "/merchant").catch(error => console.error("[Notifications] Could not create order notification:", error));
    return { ...order, items };
  }),

  updateStatus: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    orderId: z.number().int().positive(),
    status: z.enum(["confirmed", "processing", "shipped", "delivered", "cancelled"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "orders");
    const updated = await db.transaction(async tx => {
      const [order] = await tx.select().from(orders).where(and(
        eq(orders.id, input.orderId), eq(orders.businessId, input.businessId),
      )).limit(1);
      if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
      const transitions: Record<string, string[]> = {
        pending: ["confirmed", "processing", "cancelled"],
        confirmed: ["processing", "cancelled"],
        processing: ["shipped", "delivered", "cancelled"],
        shipped: ["delivered"],
        delivered: [],
        cancelled: [],
      };
      if (!transitions[order.status]?.includes(input.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `An order cannot move from ${order.status} to ${input.status}.` });
      }
      if (input.status === "cancelled" && order.paymentStatus === "pending") {
        throw new TRPCError({ code: "CONFLICT", message: "This order has a payment in progress. Verify or resolve the payment before cancelling it." });
      }
      const lines = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(orderItems.id);
      const shouldDeduct = input.status === "processing" && order.status !== "processing";
      const shouldRestock = input.status === "cancelled" && order.status === "processing";
      if ((shouldDeduct || shouldRestock) && !lines.length) {
        throw new TRPCError({ code: "CONFLICT", message: "This order has no recorded product items, so inventory cannot be changed automatically." });
      }
      for (const line of lines) {
        if (!shouldDeduct && !shouldRestock) break;
        if (!line.productId) {
          throw new TRPCError({ code: "CONFLICT", message: `${line.productName} is no longer linked to an inventory product. Resolve the catalogue record before changing this order.` });
        }
        if (shouldDeduct) {
          const [changed] = await tx.update(products).set({
            stockQuantity: sql`${products.stockQuantity} - ${line.quantity}`,
          }).where(and(
            eq(products.id, line.productId), eq(products.businessId, input.businessId),
            gte(products.stockQuantity, line.quantity),
          )).returning({ stockQuantity: products.stockQuantity });
          if (!changed) throw new TRPCError({ code: "CONFLICT", message: `Not enough stock for ${line.productName}. Adjust stock or reduce the order quantity.` });
          await tx.insert(inventoryTransactions).values({
            businessId: input.businessId, productId: line.productId, orderId: order.id,
            actorUserId: ctx.user.id, productName: line.productName, type: "sale",
            quantityChange: -line.quantity, quantityBefore: changed.stockQuantity + line.quantity,
            quantityAfter: changed.stockQuantity, note: `Stock deducted when ${order.orderNumber} moved to processing.`,
          });
        } else if (shouldRestock) {
          const [changed] = await tx.update(products).set({
            stockQuantity: sql`${products.stockQuantity} + ${line.quantity}`,
          }).where(and(eq(products.id, line.productId), eq(products.businessId, input.businessId)))
            .returning({ stockQuantity: products.stockQuantity });
          if (!changed) throw new TRPCError({ code: "CONFLICT", message: `Could not restore stock for ${line.productName}.` });
          await tx.insert(inventoryTransactions).values({
            businessId: input.businessId, productId: line.productId, orderId: order.id,
            actorUserId: ctx.user.id, productName: line.productName, type: "restock",
            quantityChange: line.quantity, quantityBefore: changed.stockQuantity - line.quantity,
            quantityAfter: changed.stockQuantity, note: `Stock restored after ${order.orderNumber} was cancelled.`,
          });
        }
      }
      const [updated] = await tx.update(orders).set({ status: input.status }).where(and(
        eq(orders.id, order.id), eq(orders.businessId, input.businessId), eq(orders.status, order.status),
      )).returning();
      if (!updated) throw new TRPCError({ code: "CONFLICT", message: "This order was updated by someone else. Refresh and try again." });
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "order.status_changed",
        entityType: "order", entityId: String(order.id),
        metadata: { from: order.status, to: input.status, inventoryAdjusted: shouldDeduct || shouldRestock },
      });
      return updated;
    });
    await notifyWorkspace(db, input.businessId, ctx.user.id, "Order status updated", `Order ${updated.orderNumber} is now ${updated.status}.`, "/merchant").catch(error => console.error("[Notifications] Could not create order status notification:", error));
    return updated;
  }),

});

export const bookingRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "bookings");
    return db.select().from(bookings).where(eq(bookings.businessId, input.businessId)).orderBy(bookings.startsAt);
  }),
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), customerId: z.number().int().positive().optional(),
    serviceId: z.number().int().positive().optional(), staffId: z.number().int().positive().optional(),
    startsAt: z.coerce.date(), endsAt: z.coerce.date(), notes: z.string().max(10000).optional(),
    contactName: z.string().trim().max(160).optional(), contactPhone: z.string().trim().max(32).optional(),
    contactEmail: z.string().trim().email().max(320).optional(),
    source: z.enum(["dashboard", "storefront", "whatsapp", "phone", "walk_in"]).default("dashboard"),
  }).refine(value => value.endsAt > value.startsAt, { message: "Booking end must be after its start.", path: ["endsAt"] })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "bookings");
    if (input.customerId) {
      const [customer] = await db.select({ id: customers.id }).from(customers)
        .where(and(eq(customers.id, input.customerId), eq(customers.businessId, input.businessId))).limit(1);
      if (!customer) throw new TRPCError({ code: "BAD_REQUEST", message: "Customer does not belong to this business." });
    }
    if (input.serviceId) {
      const [service] = await db.select({ id: services.id }).from(services)
        .where(and(eq(services.id, input.serviceId), eq(services.businessId, input.businessId))).limit(1);
      if (!service) throw new TRPCError({ code: "BAD_REQUEST", message: "Service does not belong to this business." });
    }
    if (input.staffId) {
      const [staff] = await db.select({ id: businessStaff.id }).from(businessStaff)
        .where(and(eq(businessStaff.id, input.staffId), eq(businessStaff.businessId, input.businessId), eq(businessStaff.active, true))).limit(1);
      if (!staff) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose an active staff member from this business." });
    }
    const conflictConditions = [
      eq(bookings.businessId, input.businessId),
      lt(bookings.startsAt, input.endsAt),
      gt(bookings.endsAt, input.startsAt),
      ne(bookings.status, "cancelled"),
    ];
    if (input.staffId) conflictConditions.push(eq(bookings.staffId, input.staffId));
    const [conflict] = await db.select({ id: bookings.id }).from(bookings).where(and(...conflictConditions)).limit(1);
    if (conflict) throw new TRPCError({ code: "CONFLICT", message: input.staffId ? "This staff member already has a booking at that time." : "This time overlaps an existing booking." });
    const bookingNumber = `BK-${Date.now().toString(36).toUpperCase()}`;
    const inserted = await db.insert(bookings).values({
      businessId: input.businessId, customerId: input.customerId ?? null, serviceId: input.serviceId ?? null,
      staffId: input.staffId ?? null, bookingNumber, startsAt: input.startsAt, endsAt: input.endsAt, notes: input.notes ?? null,
      contactName: input.contactName?.trim() || null, contactPhone: input.contactPhone?.trim() || null,
      contactEmail: input.contactEmail?.trim() || null, source: input.source,
    }).returning({ id: bookings.id });
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Booking could not be created." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "booking.created", entityType: "booking", entityId: String(id) });
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id)).limit(1);
    return booking;
  }),

  reschedule: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), bookingId: z.number().int().positive(),
    startsAt: z.coerce.date(), endsAt: z.coerce.date(),
    staffId: z.number().int().positive().optional().nullable(), notes: z.string().max(10000).optional().nullable(),
  }).refine(value => value.endsAt > value.startsAt, { message: "Booking end must be after its start.", path: ["endsAt"] })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "bookings");
    return db.transaction(async tx => {
      const [booking] = await tx.select().from(bookings).where(and(
        eq(bookings.id, input.bookingId), eq(bookings.businessId, input.businessId),
      )).limit(1);
      if (!booking) throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found." });
      if (["completed", "cancelled", "no_show"].includes(booking.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "A closed booking cannot be rescheduled." });
      }
      if (input.staffId) {
        const [staff] = await tx.select({ id: businessStaff.id }).from(businessStaff).where(and(
          eq(businessStaff.id, input.staffId), eq(businessStaff.businessId, input.businessId), eq(businessStaff.active, true),
        )).limit(1);
        if (!staff) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose an active staff member from this business." });
      }
      const conflictConditions = [
        eq(bookings.businessId, input.businessId), ne(bookings.id, booking.id),
        lt(bookings.startsAt, input.endsAt), gt(bookings.endsAt, input.startsAt), ne(bookings.status, "cancelled"),
      ];
      const staffId = input.staffId === undefined ? booking.staffId : input.staffId;
      if (staffId) conflictConditions.push(eq(bookings.staffId, staffId));
      const [conflict] = await tx.select({ id: bookings.id }).from(bookings).where(and(...conflictConditions)).limit(1);
      if (conflict) throw new TRPCError({ code: "CONFLICT", message: "That new time overlaps another booking." });
      const [updated] = await tx.update(bookings).set({
        startsAt: input.startsAt, endsAt: input.endsAt, staffId: staffId ?? null,
        notes: input.notes === undefined ? booking.notes : input.notes?.trim() || null,
        status: booking.status === "requested" ? "requested" : booking.status,
        updatedAt: new Date(),
      }).where(and(eq(bookings.id, booking.id), eq(bookings.businessId, input.businessId))).returning();
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "booking.rescheduled",
        entityType: "booking", entityId: String(booking.id),
        metadata: { previousStart: booking.startsAt.toISOString(), startsAt: input.startsAt.toISOString(), staffId: staffId ?? null },
      });
      return updated;
    });
  }),
  updateStatus: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), bookingId: z.number().int().positive(),
    status: z.enum(["confirmed", "completed", "cancelled", "no_show"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "bookings");
    return db.transaction(async tx => {
      const [booking] = await tx.select().from(bookings).where(and(
        eq(bookings.id, input.bookingId), eq(bookings.businessId, input.businessId),
      )).limit(1);
      if (!booking) throw new TRPCError({ code: "NOT_FOUND", message: "Booking not found." });
      const allowed: Record<string, string[]> = {
        requested: ["confirmed", "cancelled"], confirmed: ["completed", "cancelled", "no_show"],
        completed: [], cancelled: [], no_show: [],
      };
      if (!allowed[booking.status]?.includes(input.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: `A booking cannot move from ${booking.status} to ${input.status}.` });
      }
      const [updated] = await tx.update(bookings).set({ status: input.status, updatedAt: new Date() })
        .where(and(eq(bookings.id, booking.id), eq(bookings.businessId, input.businessId), eq(bookings.status, booking.status))).returning();
      if (!updated) throw new TRPCError({ code: "CONFLICT", message: "This booking changed. Refresh and try again." });
      await tx.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "booking.status_changed", entityType: "booking", entityId: String(booking.id), metadata: { from: booking.status, to: input.status } });
      return updated;
    });
  }),
});


export const inventoryRouter = router({
  summary: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "inventory");
    const [totals] = await db.select({
      products: count(),
      units: sql<number>`COALESCE(SUM(${products.stockQuantity}), 0)::int`,
      lowStock: sql<number>`COUNT(*) FILTER (WHERE ${products.stockQuantity} > 0 AND ${products.stockQuantity} <= 5)::int`,
      outOfStock: sql<number>`COUNT(*) FILTER (WHERE ${products.stockQuantity} = 0)::int`,
    }).from(products).where(and(eq(products.businessId, input.businessId), eq(products.status, "active")));
    const lowStockItems = await db.select({
      id: products.id, name: products.name, sku: products.sku, stockQuantity: products.stockQuantity,
    }).from(products).where(and(eq(products.businessId, input.businessId), eq(products.status, "active"), lte(products.stockQuantity, 5)))
      .orderBy(products.stockQuantity, products.name).limit(50);
    return { products: totals?.products ?? 0, units: totals?.units ?? 0, lowStock: totals?.lowStock ?? 0, outOfStock: totals?.outOfStock ?? 0, lowStockItems };
  }),
  history: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "inventory");
    return db.select().from(inventoryTransactions)
      .where(eq(inventoryTransactions.businessId, input.businessId))
      .orderBy(desc(inventoryTransactions.createdAt)).limit(100);
  }),
  adjustStock: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    productId: z.number().int().positive(),
    quantityChange: z.number().int().min(-100000000).max(100000000).refine(value => value !== 0, "Stock change cannot be zero."),
    note: z.string().trim().min(3).max(500),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "inventory");
    return db.transaction(async tx => {
      const [product] = await tx.select().from(products).where(and(
        eq(products.id, input.productId), eq(products.businessId, input.businessId),
      )).limit(1);
      if (!product) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found in this business." });
      const conditions = [
        eq(products.id, input.productId),
        eq(products.businessId, input.businessId),
        ...(input.quantityChange < 0 ? [gte(products.stockQuantity, Math.abs(input.quantityChange))] : []),
      ];
      const [updated] = await tx.update(products).set({
        stockQuantity: sql`${products.stockQuantity} + ${input.quantityChange}`,
      }).where(and(...conditions)).returning();
      if (!updated) throw new TRPCError({ code: "CONFLICT", message: "This adjustment would make stock negative. Check the available quantity and try again." });
      await tx.insert(inventoryTransactions).values({
        businessId: input.businessId, productId: product.id, actorUserId: ctx.user.id,
        productName: product.name, type: "adjustment", quantityChange: input.quantityChange,
        quantityBefore: updated.stockQuantity - input.quantityChange,
        quantityAfter: updated.stockQuantity, note: input.note,
      });
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "inventory.adjusted", entityType: "product", entityId: String(product.id),
        metadata: { quantityChange: input.quantityChange, quantityBefore: updated.stockQuantity - input.quantityChange, quantityAfter: updated.stockQuantity, note: input.note },
      });
      return updated;
    });
  }),
});

export const onboardingRouter = router({
  getDraft: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const [draft] = await db.select().from(onboardingDrafts).where(eq(onboardingDrafts.userId, ctx.user.id)).limit(1);
    return draft ?? null;
  }),
  saveDraft: protectedProcedure.input(z.object({
    businessName: z.string().trim().max(160).optional(),
    industryId: z.string().trim().max(80).optional(),
    businessType: z.string().trim().max(120).optional(),
    contactEmail: z.string().trim().email().max(320).optional().or(z.literal("")),
    phone: z.string().trim().max(32).optional(),
    address: z.string().trim().max(255).optional(),
    city: z.string().trim().max(120).optional(),
    state: z.string().trim().max(120).optional(),
    description: z.string().trim().max(2000).optional(),
    operatingInfo: z.record(z.string(), z.unknown()).optional(),
    serviceLocations: z.array(z.object({
      name: z.string().trim().min(1).max(80), address: z.string().trim().min(3).max(255),
      city: z.string().trim().max(120).optional(), state: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(32).optional(), active: z.boolean().default(true),
    })).max(20).optional(),
    setupMode: z.enum(["self_service", "assisted"]).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    await db.insert(onboardingDrafts).values({ userId: ctx.user.id, ...input })
      .onConflictDoUpdate({ target: onboardingDrafts.userId, set: { ...input, updatedAt: new Date() } });
    return { success: true as const };
  }),
  clearDraft: protectedProcedure.mutation(async ({ ctx }) => {
    const db = await database();
    await db.delete(onboardingDrafts).where(eq(onboardingDrafts.userId, ctx.user.id));
    return { success: true as const };
  }),
  submit: protectedProcedure.input(z.object({
    businessName: z.string().trim().min(2).max(160),
    industryId: z.string().trim().min(2).max(80),
    businessType: z.string().trim().max(120).optional(),
    contactEmail: z.string().trim().email().max(320).optional(),
    phone: z.string().trim().max(32).optional(), address: z.string().trim().max(255).optional(),
    city: z.string().trim().max(120).optional(), state: z.string().trim().max(120).optional(),
    description: z.string().trim().max(2000).optional(),
    operatingInfo: z.record(z.string(), z.unknown()).optional(),
    serviceLocations: z.array(z.object({
      name: z.string().trim().min(1).max(80), address: z.string().trim().min(3).max(255),
      city: z.string().trim().max(120).optional(), state: z.string().trim().max(120).optional(),
      phone: z.string().trim().max(32).optional(), active: z.boolean().default(true),
    })).max(20).optional(),
    setupMode: z.enum(["self_service", "assisted"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    await assertActiveIndustry(db, input.industryId, input.businessType);
    if (input.setupMode === "assisted") {
      const inserted = await db.insert(onboardingRequests).values({
        userId: ctx.user.id,
        businessName: input.businessName,
        industryId: input.industryId,
        businessType: input.businessType ?? null,
        contactEmail: input.contactEmail ?? ctx.user.email ?? null,
        phone: input.phone ?? null, address: input.address ?? null, city: input.city ?? null, state: input.state ?? null,
        description: input.description ?? null,
        operatingInfo: input.operatingInfo ?? {},
        serviceLocations: input.serviceLocations ?? [],
        setupMode: "assisted",
      }).returning({ id: onboardingRequests.id });
      const id = inserted[0]?.id;
      if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Your assisted setup request could not be saved." });
      return { mode: "assisted" as const, requestId: id };
    }

    const slug = `${slugify(input.businessName) || "business"}-${ctx.user.id}-${Date.now().toString(36)}`;
    const inserted = await db.insert(businesses).values({
      ownerUserId: ctx.user.id,
      name: input.businessName,
      slug,
      industryId: input.industryId,
      businessType: input.businessType ?? null,
      description: input.description ?? null, operatingInfo: input.operatingInfo ?? {},
      serviceLocations: input.serviceLocations ?? [],
      contactEmail: input.contactEmail ?? ctx.user.email ?? null, phone: input.phone ?? null,
      address: input.address ?? null, city: input.city ?? null, state: input.state ?? null,
      currency: "NGN",
      timezone: "Africa/Lagos",
      onboardingCompletedAt: new Date(),
    }).returning({ id: businesses.id });
    const id = inserted[0]?.id;
    if (!id) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Your business workspace could not be created." });
    await ensureFreeSubscription(db, id);
    await db.insert(auditLogs).values({
      businessId: id, actorUserId: ctx.user.id, action: "business.created",
      entityType: "business", entityId: String(id),
    });
    const [business] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
    return { mode: "self_service" as const, business };
  }),
});


export const platformAdminRouter = router({
  stats: adminProcedure.query(async () => {
    const db = await database();
    const [businessCount] = await db.select({ value: count() }).from(businesses);
    const [activeBusinessCount] = await db.select({ value: count() }).from(businesses).where(eq(businesses.status, "active"));
    const [productCount] = await db.select({ value: count() }).from(products);
    const [orderCount] = await db.select({ value: count() }).from(orders);
    const [requestCount] = await db.select({ value: count() }).from(onboardingRequests);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [usage] = await db.select({
      requests: count(),
      totalTokens: sql<number>`COALESCE(SUM(${aiUsage.totalTokens}), 0)::int`,
      estimatedCost: sql<string>`COALESCE(SUM(${aiUsage.estimatedCost}), 0)::text`,
    }).from(aiUsage).where(gte(aiUsage.createdAt, thirtyDaysAgo));
    const [merchantSales] = await db.select({
      total: sql<string>`COALESCE(SUM(${payments.amount}), 0)::text`,
    }).from(payments).where(and(eq(payments.status, "paid"), gte(payments.paidAt, thirtyDaysAgo)));
    const [subscriptionMrr] = await db.select({
      total: sql<string>`COALESCE(SUM(${subscriptionPlans.monthlyPrice}), 0)::text`,
    }).from(subscriptions).innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
      .where(eq(subscriptions.status, "active"));
    return {
      businesses: businessCount?.value ?? 0,
      activeBusinesses: activeBusinessCount?.value ?? 0,
      products: productCount?.value ?? 0,
      orders: orderCount?.value ?? 0,
      onboardingRequests: requestCount?.value ?? 0,
      aiRequestsLast30Days: usage?.requests ?? 0,
      aiTokensLast30Days: usage?.totalTokens ?? 0,
      aiEstimatedCostLast30Days: usage?.estimatedCost ?? "0",
      merchantSalesLast30Days: merchantSales?.total ?? "0",
      subscriptionMrrEstimate: subscriptionMrr?.total ?? "0",
    };
  }),
  aiUsage: adminProcedure.query(async () => {
    const db = await database();
    return db.select({
      businessId: aiUsage.businessId,
      businessName: businesses.name,
      userId: aiUsage.userId,
      feature: aiUsage.feature,
      model: aiUsage.model,
      inputTokens: aiUsage.inputTokens,
      outputTokens: aiUsage.outputTokens,
      totalTokens: aiUsage.totalTokens,
      units: aiUsage.units,
      createdAt: aiUsage.createdAt,
    }).from(aiUsage)
      .innerJoin(businesses, eq(aiUsage.businessId, businesses.id))
      .orderBy(desc(aiUsage.createdAt))
      .limit(100);
  }),
  accounts: adminProcedure.query(async () => {
    const db = await database();
    return db.select({
      id: users.id, name: users.name, email: users.email, role: users.role,
      accountStatus: users.accountStatus, suspendedAt: users.suspendedAt,
      suspensionReason: users.suspensionReason, createdAt: users.createdAt,
    }).from(users).orderBy(desc(users.createdAt)).limit(500);
  }),
  businesses: adminProcedure.query(async () => {
    const db = await database();
    return db.select().from(businesses).orderBy(businesses.createdAt);
  }),
  onboardingRequests: adminProcedure.query(async () => {
    const db = await database();
    return db.select().from(onboardingRequests).orderBy(onboardingRequests.createdAt);
  }),
  updateOnboardingStatus: adminProcedure.input(z.object({
    requestId: z.number().int().positive(),
    status: z.enum(["new", "reviewing", "approved", "rejected"]),
  })).mutation(async ({ input }) => {
    const db = await database();
    await db.update(onboardingRequests).set({ status: input.status }).where(eq(onboardingRequests.id, input.requestId));
    return { success: true };
  }),

  plans: adminProcedure.query(async () => {
    const db = await database();
    return db.select().from(subscriptionPlans).orderBy(subscriptionPlans.sortOrder);
  }),
  updatePlan: adminProcedure.input(z.object({
    planId: z.number().int().positive(),
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    monthlyPrice: z.number().finite().min(0).max(9999999999).optional(),
    productLimit: z.number().int().min(1).max(1000000).optional(),
    staffLimit: z.number().int().min(1).max(10000).optional(),
    aiMonthlyTokenLimit: z.number().int().min(0).max(1000000000).optional(),
    whatsappEnabled: z.boolean().optional(),
    customDomain: z.boolean().optional(),
    features: z.array(z.string().trim().min(1).max(160)).max(30).optional(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(1000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const [existingPlan] = await db.select({ code: subscriptionPlans.code }).from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, input.planId)).limit(1);
    if (!existingPlan) throw new TRPCError({ code: "NOT_FOUND", message: "Subscription plan not found." });
    if (existingPlan.code === "FREE" && input.active === false) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "The FREE plan must remain active as the fallback for every business." });
    }
    const { planId, monthlyPrice, ...rest } = input;
    const [updated] = await db.update(subscriptionPlans).set({
      ...rest,
      ...(monthlyPrice !== undefined ? { monthlyPrice: monthlyPrice.toFixed(2) } : {}),
      updatedAt: new Date(),
    }).where(eq(subscriptionPlans.id, planId)).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Subscription plan not found." });
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "platform.plan_updated",
      entityType: "subscription_plan", entityId: updated.code,
      metadata: { monthlyPrice: updated.monthlyPrice, productLimit: updated.productLimit, staffLimit: updated.staffLimit, aiMonthlyTokenLimit: updated.aiMonthlyTokenLimit, active: updated.active },
    });
    return updated;
  }),

  subscriptions: adminProcedure.query(async () => {
    const db = await database();
    return db.select({
      businessId: subscriptions.businessId,
      businessName: businesses.name,
      planCode: subscriptionPlans.code,
      planName: subscriptionPlans.name,
      status: subscriptions.status,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      updatedAt: subscriptions.updatedAt,
    }).from(subscriptions)
      .innerJoin(businesses, eq(subscriptions.businessId, businesses.id))
      .innerJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
      .orderBy(desc(subscriptions.updatedAt));
  }),
  subscriptionRequests: adminProcedure.query(async () => {
    const db = await database();
    return db.select({
      id: subscriptionRequests.id,
      businessId: subscriptionRequests.businessId,
      businessName: businesses.name,
      userId: subscriptionRequests.userId,
      requestedPlanCode: subscriptionPlans.code,
      requestedPlanName: subscriptionPlans.name,
      status: subscriptionRequests.status,
      note: subscriptionRequests.note,
      createdAt: subscriptionRequests.createdAt,
    }).from(subscriptionRequests)
      .innerJoin(businesses, eq(subscriptionRequests.businessId, businesses.id))
      .innerJoin(subscriptionPlans, eq(subscriptionRequests.requestedPlanId, subscriptionPlans.id))
      .orderBy(desc(subscriptionRequests.createdAt));
  }),
  reviewSubscriptionRequest: adminProcedure.input(z.object({
    requestId: z.number().int().positive(),
    status: z.enum(["approved", "rejected"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    return db.transaction(async tx => {
      const [request] = await tx.select().from(subscriptionRequests)
        .where(eq(subscriptionRequests.id, input.requestId)).limit(1);
      if (!request) throw new TRPCError({ code: "NOT_FOUND", message: "Plan change request not found." });
      if (request.status !== "new") throw new TRPCError({ code: "CONFLICT", message: "This request has already been reviewed." });
      if (input.status === "approved") {
        const [requestedPlan] = await tx.select({ active: subscriptionPlans.active }).from(subscriptionPlans)
          .where(eq(subscriptionPlans.id, request.requestedPlanId)).limit(1);
        if (!requestedPlan?.active) throw new TRPCError({ code: "CONFLICT", message: "This plan is no longer available. Reject the request or ask the merchant to choose another plan." });
        await tx.insert(subscriptions).values({
          businessId: request.businessId, planId: request.requestedPlanId, status: "active",
          currentPeriodStart: new Date(), currentPeriodEnd: null,
        }).onConflictDoUpdate({
          target: subscriptions.businessId,
          set: { planId: request.requestedPlanId, status: "active", currentPeriodStart: new Date(), currentPeriodEnd: null, updatedAt: new Date() },
        });
      }
      await tx.update(subscriptionRequests).set({
        status: input.status, reviewedBy: ctx.user.id, reviewedAt: new Date(),
      }).where(eq(subscriptionRequests.id, request.id));
      await tx.insert(auditLogs).values({
        businessId: request.businessId, actorUserId: ctx.user.id,
        action: "subscription.request_reviewed", entityType: "subscription_request",
        entityId: String(request.id), metadata: { status: input.status, planId: request.requestedPlanId },
      });
      return { success: true, status: input.status };
    });
  }),

  updateAccountStatus: adminProcedure.input(z.object({
    userId: z.number().int().positive(),
    status: z.enum(["active", "suspended"]),
    reason: z.string().trim().min(3).max(500),
  })).mutation(async ({ ctx, input }) => {
    if (input.userId === ctx.user.id && input.status === "suspended") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "You cannot suspend your own platform administrator account." });
    }
    const db = await database();
    return db.transaction(async tx => {
      const [before] = await tx.select({ id: users.id, accountStatus: users.accountStatus })
        .from(users).where(eq(users.id, input.userId)).limit(1).for("update");
      if (!before) throw new TRPCError({ code: "NOT_FOUND", message: "Account not found." });
      const [updated] = await tx.update(users).set({
        accountStatus: input.status,
        suspendedAt: input.status === "suspended" ? new Date() : null,
        suspensionReason: input.status === "suspended" ? input.reason : null,
        sessionVersion: sql`${users.sessionVersion} + 1`,
        updatedAt: new Date(),
      }).where(eq(users.id, input.userId)).returning({ id: users.id, accountStatus: users.accountStatus, suspendedAt: users.suspendedAt });
      await tx.insert(auditLogs).values({
        actorUserId: ctx.user.id, action: input.status === "suspended" ? "account.suspended" : "account.reinstated",
        entityType: "user", entityId: String(input.userId),
        metadata: { from: before.accountStatus, to: input.status, reason: input.reason },
      });
      return updated;
    });
  }),

  updateBusinessStatus: adminProcedure.input(z.object({
    businessId: z.number().int().positive(),
    status: z.enum(["active", "suspended", "archived"]),
    reason: z.string().trim().min(3).max(500),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    return db.transaction(async tx => {
      const [before] = await tx.select({ id: businesses.id, status: businesses.status })
        .from(businesses).where(eq(businesses.id, input.businessId)).limit(1).for("update");
      if (!before) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
      const [updated] = await tx.update(businesses).set({ status: input.status, updatedAt: new Date() })
        .where(eq(businesses.id, input.businessId)).returning();
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "platform.business_status_changed", entityType: "business", entityId: String(input.businessId),
        metadata: { from: before.status, to: input.status, reason: input.reason },
      });
      return updated;
    });
  }),
  setBusinessSubscription: adminProcedure.input(z.object({
    businessId: z.number().int().positive(),
    planId: z.number().int().positive(),
    status: z.enum(["active", "paused", "cancelled"]),
    periodEnd: z.string().datetime().nullable().optional(),
    reason: z.string().trim().min(3).max(500),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    return db.transaction(async tx => {
      const [business] = await tx.select({ id: businesses.id }).from(businesses)
        .where(eq(businesses.id, input.businessId)).limit(1);
      if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
      const [plan] = await tx.select({ id: subscriptionPlans.id, code: subscriptionPlans.code, active: subscriptionPlans.active })
        .from(subscriptionPlans).where(eq(subscriptionPlans.id, input.planId)).limit(1);
      if (!plan) throw new TRPCError({ code: "NOT_FOUND", message: "Subscription plan not found." });
      if (!plan.active && input.status === "active") throw new TRPCError({ code: "BAD_REQUEST", message: "An inactive plan cannot be assigned to an active subscription." });
      const now = new Date();
      const [saved] = await tx.insert(subscriptions).values({
        businessId: input.businessId, planId: input.planId, status: input.status,
        currentPeriodStart: now, currentPeriodEnd: input.periodEnd ? new Date(input.periodEnd) : null,
      }).onConflictDoUpdate({
        target: subscriptions.businessId,
        set: { planId: input.planId, status: input.status, currentPeriodStart: now,
          currentPeriodEnd: input.periodEnd ? new Date(input.periodEnd) : null, updatedAt: now },
      }).returning();
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "platform.subscription_admin_changed", entityType: "subscription", entityId: String(input.businessId),
        metadata: { planCode: plan.code, status: input.status, reason: input.reason },
      });
      return saved;
    });
  }),
  auditLogs: adminProcedure.input(z.object({
    businessId: z.number().int().positive().optional(),
    limit: z.number().int().min(1).max(200).default(100),
  }).optional()).query(async ({ input }) => {
    const db = await database();
    const filters = input?.businessId ? [eq(auditLogs.businessId, input.businessId)] : [];
    return db.select({
      id: auditLogs.id, businessId: auditLogs.businessId, businessName: businesses.name,
      actorUserId: auditLogs.actorUserId, actorName: users.name, actorEmail: users.email,
      action: auditLogs.action, entityType: auditLogs.entityType, entityId: auditLogs.entityId,
      metadata: auditLogs.metadata, createdAt: auditLogs.createdAt,
    }).from(auditLogs)
      .leftJoin(businesses, eq(auditLogs.businessId, businesses.id))
      .leftJoin(users, eq(auditLogs.actorUserId, users.id))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(auditLogs.createdAt)).limit(input?.limit ?? 100);
  }),
  supportTickets: adminProcedure.query(async () => {
    const db = await database();
    return db.select({
      id: supportTickets.id, businessId: supportTickets.businessId, businessName: businesses.name,
      createdByUserId: supportTickets.createdByUserId, subject: supportTickets.subject,
      message: supportTickets.message, priority: supportTickets.priority, status: supportTickets.status,
      adminReply: supportTickets.adminReply, createdAt: supportTickets.createdAt, updatedAt: supportTickets.updatedAt,
    }).from(supportTickets).innerJoin(businesses, eq(supportTickets.businessId, businesses.id))
      .orderBy(desc(supportTickets.createdAt)).limit(200);
  }),
  updateSupportTicket: adminProcedure.input(z.object({
    ticketId: z.number().int().positive(),
    status: z.enum(["open", "in_progress", "resolved", "closed"]),
    adminReply: z.string().trim().max(5000).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    return db.transaction(async tx => {
      const [ticket] = await tx.select().from(supportTickets)
        .where(eq(supportTickets.id, input.ticketId)).limit(1).for("update");
      if (!ticket) throw new TRPCError({ code: "NOT_FOUND", message: "Support ticket not found." });
      const [updated] = await tx.update(supportTickets).set({
        status: input.status,
        ...(input.adminReply !== undefined ? { adminReply: input.adminReply } : {}),
        resolvedAt: input.status === "resolved" || input.status === "closed" ? new Date() : null,
        updatedAt: new Date(),
      }).where(eq(supportTickets.id, input.ticketId)).returning();
      await tx.insert(auditLogs).values({
        businessId: ticket.businessId, actorUserId: ctx.user.id,
        action: "platform.support_ticket_updated", entityType: "support_ticket", entityId: String(ticket.id),
        metadata: { status: input.status, replied: input.adminReply !== undefined },
      });
      return updated;
    });
  }),

});


export const businessTeamRouter = router({
  list: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "team");
    const [business] = await db.select({ ownerUserId: businesses.ownerUserId }).from(businesses)
      .where(eq(businesses.id, input.businessId)).limit(1);
    const members = await db.select({
      id: businessMembers.id, userId: businessMembers.userId, name: users.name, email: users.email,
      role: businessMembers.role, permissions: businessMembers.permissions, status: businessMembers.status, createdAt: businessMembers.createdAt,
    }).from(businessMembers).innerJoin(users, eq(businessMembers.userId, users.id))
      .where(eq(businessMembers.businessId, input.businessId)).orderBy(businessMembers.createdAt);
    const invitations = await db.select({
      id: businessInvitations.id, invitedEmail: businessInvitations.invitedEmail,
      role: businessInvitations.role, expiresAt: businessInvitations.expiresAt,
      createdAt: businessInvitations.createdAt,
    }).from(businessInvitations).where(and(
      eq(businessInvitations.businessId, input.businessId),
      sql`${businessInvitations.acceptedAt} IS NULL`,
      sql`${businessInvitations.revokedAt} IS NULL`,
      gt(businessInvitations.expiresAt, new Date()),
    )).orderBy(desc(businessInvitations.createdAt));
    const owner = await db.select({ id: users.id, name: users.name, email: users.email })
      .from(users).where(eq(users.id, business.ownerUserId)).limit(1);
    return { owner: owner[0] ?? null, members, invitations };
  }),

  invite: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    email: z.string().trim().email().max(320),
    role: z.enum(["manager", "staff", "viewer"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "team");
    const [business] = await db.select({ id: businesses.id, name: businesses.name, ownerUserId: businesses.ownerUserId })
      .from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    const [actorMembership] = await db.select({ role: businessMembers.role }).from(businessMembers)
      .where(and(eq(businessMembers.businessId, input.businessId), eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active"))).limit(1);
    if (business?.ownerUserId !== ctx.user.id && !canManageBusinessTeam(actorMembership?.role ?? "")) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only the business owner or an administrator can invite team members." });
    }
    const email = input.email.toLowerCase();
    if (ctx.user.email?.toLowerCase() === email) throw new TRPCError({ code: "BAD_REQUEST", message: "You are already the owner of this workspace." });
    const [existingUser] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existingUser) {
      const [existingMember] = await db.select({ id: businessMembers.id }).from(businessMembers)
        .where(and(eq(businessMembers.businessId, input.businessId), eq(businessMembers.userId, existingUser.id))).limit(1);
      if (existingMember) throw new TRPCError({ code: "CONFLICT", message: "This person is already a member of the workspace." });
    }
    const plan = await getBusinessPlan(db, input.businessId);

    const apiKey = process.env.RESEND_API_KEY ?? "";
    const from = process.env.RESEND_FROM_EMAIL ?? "";
    const appUrl = (process.env.APP_URL ?? (process.env.APP_DOMAIN ? `https://${process.env.APP_DOMAIN}` : "")).replace(/\/+$/, "");
    if (!apiKey || !from || !appUrl) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Team invitations require RESEND_API_KEY, RESEND_FROM_EMAIL and APP_URL (or APP_DOMAIN) to be configured." });
    const rawToken = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const invitation = await db.transaction(async tx => {
      await tx.select({ id: businesses.id }).from(businesses)
        .where(eq(businesses.id, input.businessId)).for("update");
      const [existingInvite] = await tx.select({ id: businessInvitations.id }).from(businessInvitations).where(and(
        eq(businessInvitations.businessId, input.businessId), eq(businessInvitations.invitedEmail, email),
        sql`${businessInvitations.acceptedAt} IS NULL`, sql`${businessInvitations.revokedAt} IS NULL`,
        gt(businessInvitations.expiresAt, new Date()),
      )).limit(1);
      if (existingInvite) throw new TRPCError({ code: "CONFLICT", message: "There is already a pending invitation for this email." });
      const [memberCount] = await tx.select({ value: count() }).from(businessMembers)
        .where(and(eq(businessMembers.businessId, input.businessId), eq(businessMembers.status, "active")));
      const [pendingCount] = await tx.select({ value: count() }).from(businessInvitations).where(and(
        eq(businessInvitations.businessId, input.businessId), sql`${businessInvitations.acceptedAt} IS NULL`,
        sql`${businessInvitations.revokedAt} IS NULL`, gt(businessInvitations.expiresAt, new Date()),
      ));
      if ((memberCount?.value ?? 0) + (pendingCount?.value ?? 0) >= plan.staffLimit) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: `The ${plan.name} plan allows ${plan.staffLimit} staff seat(s). Upgrade your plan to invite more people.` });
      }
      const [created] = await tx.insert(businessInvitations).values({
        businessId: input.businessId, invitedEmail: email, role: input.role, tokenHash,
        invitedByUserId: ctx.user.id, expiresAt,
      }).returning({ id: businessInvitations.id });
      return created;
    });
    const inviteUrl = `${appUrl}/register?invite=${rawToken}`;
    try {
      const response = await fetch(process.env.RESEND_API_URL ?? "https://api.resend.com/emails", {
        method: "POST", headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({
          from, to: [email], subject: `Invitation to join ${business?.name ?? "a NaijaShop workspace"}`,
          text: `You have been invited to join ${business?.name ?? "a NaijaShop workspace"} as ${input.role}. Sign in or create an account using ${email}, then accept the invitation here: ${inviteUrl}. This invitation expires in 7 days.`,
        }),
      });
      const result = await response.json().catch(() => ({})) as { id?: string; message?: string };
      if (!response.ok || !result.id) throw new Error(result.message ?? "Email provider rejected the invitation.");
    } catch (error) {
      await db.delete(businessInvitations).where(eq(businessInvitations.id, invitation.id));
      throw new TRPCError({ code: "BAD_GATEWAY", message: "The invitation email could not be sent. No invitation was left pending." });
    }
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "team.invitation_sent",
      entityType: "business_invitation", entityId: String(invitation.id), metadata: { email, role: input.role },
    });
    return { success: true as const, invitationId: invitation.id, expiresAt };
  }),

  accept: protectedProcedure.input(z.object({ token: z.string().regex(/^[a-f0-9]{64}$/i) })).mutation(async ({ ctx, input }) => {
    const accountEmail = ctx.user.email?.toLowerCase();
    if (!accountEmail) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Add an email address to your account before accepting a workspace invitation." });
    const db = await database();
    const tokenHash = createHash("sha256").update(input.token).digest("hex");
    return db.transaction(async tx => {
      const [invitation] = await tx.select().from(businessInvitations).where(and(
        eq(businessInvitations.tokenHash, tokenHash), sql`${businessInvitations.acceptedAt} IS NULL`,
        sql`${businessInvitations.revokedAt} IS NULL`, gt(businessInvitations.expiresAt, new Date()),
      )).limit(1).for("update");
      if (!invitation) throw new TRPCError({ code: "NOT_FOUND", message: "This invitation is invalid, expired or has already been used." });
      if (invitation.invitedEmail.toLowerCase() !== accountEmail) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Sign in using the email address this invitation was sent to." });
      }
      const [business] = await tx.select({ id: businesses.id, status: businesses.status }).from(businesses)
        .where(eq(businesses.id, invitation.businessId)).limit(1);
      if (!business || business.status !== "active") throw new TRPCError({ code: "FORBIDDEN", message: "This business workspace is not available." });
      await tx.insert(businessMembers).values({
        businessId: invitation.businessId, userId: ctx.user.id, role: invitation.role, status: "active",
      }).onConflictDoUpdate({
        target: [businessMembers.businessId, businessMembers.userId],
        set: { role: invitation.role, status: "active" },
      });
      await tx.update(businessInvitations).set({ acceptedAt: new Date() }).where(eq(businessInvitations.id, invitation.id));
      await tx.insert(auditLogs).values({
        businessId: invitation.businessId, actorUserId: ctx.user.id, action: "team.invitation_accepted",
        entityType: "business_member", entityId: String(ctx.user.id), metadata: { role: invitation.role },
      });
      return { success: true as const, businessId: invitation.businessId };
    });
  }),

  updateRole: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), memberId: z.number().int().positive(),
    role: z.enum(["manager", "staff", "viewer"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "team");
    const [business] = await db.select({ ownerUserId: businesses.ownerUserId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    const [actor] = await db.select({ role: businessMembers.role }).from(businessMembers).where(and(
      eq(businessMembers.businessId, input.businessId), eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active"),
    )).limit(1);
    if (business?.ownerUserId !== ctx.user.id && !canManageBusinessTeam(actor?.role ?? "")) throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner or an administrator can change team roles." });
    const [member] = await db.update(businessMembers).set({ role: input.role }).where(and(
      eq(businessMembers.id, input.memberId), eq(businessMembers.businessId, input.businessId),
    )).returning();
    if (!member) throw new TRPCError({ code: "NOT_FOUND", message: "Team member not found." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "team.role_updated", entityType: "business_member", entityId: String(member.userId), metadata: { role: input.role } });
    return { success: true as const };
  }),

  remove: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), memberId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "team");
    const [business] = await db.select({ ownerUserId: businesses.ownerUserId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    const [actor] = await db.select({ role: businessMembers.role }).from(businessMembers).where(and(
      eq(businessMembers.businessId, input.businessId), eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active"),
    )).limit(1);
    if (business?.ownerUserId !== ctx.user.id && !canManageBusinessTeam(actor?.role ?? "")) throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner or an administrator can remove team members." });
    const [member] = await db.select({ userId: businessMembers.userId }).from(businessMembers).where(and(
      eq(businessMembers.id, input.memberId), eq(businessMembers.businessId, input.businessId),
    )).limit(1);
    if (!member) throw new TRPCError({ code: "NOT_FOUND", message: "Team member not found." });
    if (member.userId === business?.ownerUserId) throw new TRPCError({ code: "FORBIDDEN", message: "The business owner cannot be removed from their own workspace." });
    await db.update(businessMembers).set({ status: "inactive" }).where(and(
      eq(businessMembers.id, input.memberId), eq(businessMembers.businessId, input.businessId),
    ));
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "team.member_deactivated", entityType: "business_member", entityId: String(member.userId) });
    return { success: true as const };
  }),


  setMemberStatus: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), memberId: z.number().int().positive(),
    status: z.enum(["active", "inactive"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "team");
    const [business] = await db.select({ ownerUserId: businesses.ownerUserId }).from(businesses)
      .where(eq(businesses.id, input.businessId)).limit(1);
    const [actor] = await db.select({ role: businessMembers.role }).from(businessMembers).where(and(
      eq(businessMembers.businessId, input.businessId), eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active"),
    )).limit(1);
    if (business?.ownerUserId !== ctx.user.id && !canManageBusinessTeam(actor?.role ?? "")) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner or an administrator can change team member status." });
    }
    const [member] = await db.select({ userId: businessMembers.userId, status: businessMembers.status }).from(businessMembers)
      .where(and(eq(businessMembers.id, input.memberId), eq(businessMembers.businessId, input.businessId))).limit(1);
    if (!member) throw new TRPCError({ code: "NOT_FOUND", message: "Team member not found." });
    if (member.userId === business?.ownerUserId) throw new TRPCError({ code: "FORBIDDEN", message: "The business owner cannot be deactivated." });
    if (input.status === "active" && member.status !== "active") {
      const plan = await getBusinessPlan(db, input.businessId);
      const [activeCount] = await db.select({ value: count() }).from(businessMembers).where(and(
        eq(businessMembers.businessId, input.businessId), eq(businessMembers.status, "active"),
      ));
      if ((activeCount?.value ?? 0) >= plan.staffLimit) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: `The ${plan.name} plan allows ${plan.staffLimit} staff seat(s). Upgrade the plan before reactivating this member.` });
      }
    }
    await db.update(businessMembers).set({ status: input.status }).where(and(
      eq(businessMembers.id, input.memberId), eq(businessMembers.businessId, input.businessId),
    ));
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: input.status === "active" ? "team.member_reactivated" : "team.member_deactivated",
      entityType: "business_member", entityId: String(member.userId),
    });
    return { success: true as const, status: input.status };
  }),

  updatePermissions: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    memberId: z.number().int().positive(),
    permissions: z.record(z.string().max(40), z.object({
      read: z.boolean().optional(),
      write: z.boolean().optional(),
    })).refine(value => Object.keys(value).length <= 20, "Too many permission modules."),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "team");
    const [business] = await db.select({ ownerUserId: businesses.ownerUserId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    const [actor] = await db.select({ role: businessMembers.role }).from(businessMembers).where(and(
      eq(businessMembers.businessId, input.businessId), eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active"),
    )).limit(1);
    if (business?.ownerUserId !== ctx.user.id && !canManageBusinessTeam(actor?.role ?? "")) throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner or a manager can change module permissions." });
    for (const [module, permission] of Object.entries(input.permissions)) {
      if (permission.write === true && permission.read === false) throw new TRPCError({ code: "BAD_REQUEST", message: `Write access for ${module} requires read access.` });
    }
    const [updated] = await db.update(businessMembers).set({ permissions: input.permissions }).where(and(
      eq(businessMembers.id, input.memberId), eq(businessMembers.businessId, input.businessId),
    )).returning({ id: businessMembers.id, permissions: businessMembers.permissions });
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Team member not found." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "team.permissions_updated", entityType: "business_member", entityId: String(input.memberId), metadata: { modules: Object.keys(input.permissions) } });
    return updated;
  }),

  revokeInvitation: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), invitationId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "team");
    const [business] = await db.select({ ownerUserId: businesses.ownerUserId }).from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    const [actor] = await db.select({ role: businessMembers.role }).from(businessMembers).where(and(
      eq(businessMembers.businessId, input.businessId), eq(businessMembers.userId, ctx.user.id), eq(businessMembers.status, "active"),
    )).limit(1);
    if (business?.ownerUserId !== ctx.user.id && !canManageBusinessTeam(actor?.role ?? "")) throw new TRPCError({ code: "FORBIDDEN", message: "Only the owner or an administrator can revoke invitations." });
    const [revoked] = await db.update(businessInvitations).set({ revokedAt: new Date() }).where(and(
      eq(businessInvitations.id, input.invitationId), eq(businessInvitations.businessId, input.businessId),
      sql`${businessInvitations.acceptedAt} IS NULL`, sql`${businessInvitations.revokedAt} IS NULL`,
    )).returning({ id: businessInvitations.id });
    if (!revoked) throw new TRPCError({ code: "NOT_FOUND", message: "Pending invitation not found." });
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "team.invitation_revoked", entityType: "business_invitation", entityId: String(input.invitationId) });
    return { success: true as const };
  }),
});

export const mediaRouter = router({
  list: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    purpose: z.enum(["logo", "hero", "website", "document"]).optional(),
  })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "media");
    const rows = await db.select({
      id: mediaAssets.id, purpose: mediaAssets.purpose, fileName: mediaAssets.fileName,
      url: mediaAssets.url, objectKey: mediaAssets.objectKey,
      contentType: mediaAssets.contentType, sizeBytes: mediaAssets.sizeBytes,
      createdAt: mediaAssets.createdAt,
    }).from(mediaAssets).where(and(
      eq(mediaAssets.businessId, input.businessId), eq(mediaAssets.status, "active"),
      ...(input.purpose ? [eq(mediaAssets.purpose, input.purpose)] : []),
    )).orderBy(desc(mediaAssets.createdAt)).limit(200);
    const [usage] = await db.select({ bytes: sql<number>`coalesce(sum(${mediaAssets.sizeBytes}), 0)` })
      .from(mediaAssets).where(eq(mediaAssets.businessId, input.businessId));
    const quotaBytes = Math.max(25 * 1024 * 1024, Number(process.env.BUSINESS_MEDIA_LIMIT_BYTES ?? 262144000));
    const assets = rows.map(({ objectKey, ...asset }) => ({
      ...asset, isPrivate: objectKey.startsWith("private/"),
    }));
    return { assets, usageBytes: Number(usage?.bytes ?? 0), quotaBytes };
  }),

  upload: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    purpose: z.enum(["logo", "hero", "website", "document"]),
    fileName: z.string().trim().min(1).max(180),
    contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
    dataBase64: z.string().min(1).max(7_000_000),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "media");
    const encoded = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
    const data = Buffer.from(encoded, "base64");
    if (!data.length || data.length > 5 * 1024 * 1024) throw new TRPCError({ code: "BAD_REQUEST", message: "Images must be smaller than 5 MB." });
    const signatures: Record<string, (bytes: Buffer) => boolean> = {
      "image/jpeg": bytes => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
      "image/png": bytes => bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      "image/webp": bytes => bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP",
      "image/avif": bytes => bytes.length >= 12 && bytes.toString("ascii", 4, 8) === "ftyp" && /avif|avis/.test(bytes.toString("ascii", 8, 16)),
    };
    if (!signatures[input.contentType](data)) throw new TRPCError({ code: "BAD_REQUEST", message: "The uploaded file does not match its declared image format." });
    const [usage] = await db.select({ bytes: sql<number>`coalesce(sum(${mediaAssets.sizeBytes}), 0)` }).from(mediaAssets)
      .where(and(eq(mediaAssets.businessId, input.businessId), eq(mediaAssets.status, "active")));
    const quotaBytes = Math.max(25 * 1024 * 1024, Number(process.env.BUSINESS_MEDIA_LIMIT_BYTES ?? 262144000));
    if (Number(usage?.bytes ?? 0) + data.length > quotaBytes) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "This business has reached its media storage limit. Archive or delete unused assets before uploading more." });
    const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" } as const)[input.contentType];
    const objectKey = `businesses/${input.businessId}/media/${input.purpose}/${crypto.randomUUID()}.${extension}`;
    try {
      const uploaded = await storagePutPublic(objectKey, data, input.contentType);
      const [asset] = await db.insert(mediaAssets).values({
        businessId: input.businessId, uploadedByUserId: ctx.user.id, purpose: input.purpose,
        fileName: input.fileName, objectKey: uploaded.key, url: uploaded.url,
        contentType: input.contentType, sizeBytes: data.length,
      }).returning({
        id: mediaAssets.id, purpose: mediaAssets.purpose, fileName: mediaAssets.fileName,
        url: mediaAssets.url, contentType: mediaAssets.contentType, sizeBytes: mediaAssets.sizeBytes,
      });
      await db.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "media.uploaded",
        entityType: "media_asset", entityId: String(asset.id), metadata: { purpose: input.purpose, sizeBytes: data.length },
      });
      return asset;
    } catch (error) {
      throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: error instanceof Error && error.message.includes("R2 is not configured")
        ? "Media storage is not configured. Add the Cloudflare R2 credentials before uploading assets."
        : "The media asset could not be stored. Check storage configuration and try again." });
    }
  }),

  uploadPrivateDocument: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    fileName: z.string().trim().min(1).max(180),
    contentType: z.literal("application/pdf"),
    dataBase64: z.string().min(1).max(14_000_000),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "media");
    const encoded = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
    const data = Buffer.from(encoded, "base64");
    if (!data.length || data.length > 10 * 1024 * 1024) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "PDF documents must be smaller than 10 MB." });
    }
    if (data.subarray(0, 5).toString("ascii") !== "%PDF-") {
      throw new TRPCError({ code: "BAD_REQUEST", message: "The uploaded file is not a valid PDF document." });
    }
    const [usage] = await db.select({ bytes: sql<number>`coalesce(sum(${mediaAssets.sizeBytes}), 0)` })
      .from(mediaAssets).where(and(eq(mediaAssets.businessId, input.businessId), eq(mediaAssets.status, "active")));
    const quotaBytes = Math.max(25 * 1024 * 1024, Number(process.env.BUSINESS_MEDIA_LIMIT_BYTES ?? 262144000));
    if (Number(usage?.bytes ?? 0) + data.length > quotaBytes) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "This business has reached its media storage limit." });
    }
    const safeName = input.fileName.replace(/[\/\x00-\x1f\\]/g, "_");
    const key = `businesses/${input.businessId}/documents/${crypto.randomUUID()}.pdf`;
    try {
      const uploaded = await storagePutPrivate(key, data, "application/pdf");
      const [asset] = await db.insert(mediaAssets).values({
        businessId: input.businessId, uploadedByUserId: ctx.user.id, purpose: "document",
        fileName: safeName, objectKey: uploaded.key, url: "", contentType: "application/pdf", sizeBytes: data.length,
      }).returning({ id: mediaAssets.id, fileName: mediaAssets.fileName, contentType: mediaAssets.contentType, sizeBytes: mediaAssets.sizeBytes });
      await db.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "media.private_document_uploaded",
        entityType: "media_asset", entityId: String(asset.id), metadata: { sizeBytes: data.length },
      });
      return { ...asset, isPrivate: true };
    } catch (error) {
      throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: error instanceof Error && error.message.includes("R2 is not configured")
        ? "Private file storage is not configured. Add the Cloudflare R2 credentials before uploading documents."
        : "The private document could not be stored. Check storage configuration and try again." });
    }
  }),

  getPrivateDocumentUrl: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), assetId: z.number().int().positive(),
  })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "media");
    const [asset] = await db.select({ objectKey: mediaAssets.objectKey, contentType: mediaAssets.contentType })
      .from(mediaAssets).where(and(
        eq(mediaAssets.id, input.assetId), eq(mediaAssets.businessId, input.businessId),
        eq(mediaAssets.purpose, "document"), eq(mediaAssets.status, "active"),
      )).limit(1);
    if (!asset || !asset.objectKey.startsWith("private/")) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Private document not found." });
    }
    try {
      return { url: await storageGetSignedUrl(asset.objectKey, 300), expiresInSeconds: 300 };
    } catch {
      throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "The private document is temporarily unavailable." });
    }
  }),

  delete: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), assetId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "media");
    const [asset] = await db.select({ id: mediaAssets.id, objectKey: mediaAssets.objectKey }).from(mediaAssets).where(and(
      eq(mediaAssets.id, input.assetId), eq(mediaAssets.businessId, input.businessId),
    )).limit(1);
    if (!asset) throw new TRPCError({ code: "NOT_FOUND", message: "Media asset not found." });
    try { await storageDelete(asset.objectKey); }
    catch { throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "The stored image could not be deleted. Check R2 configuration and try again." }); }
    await db.delete(mediaAssets).where(and(eq(mediaAssets.id, input.assetId), eq(mediaAssets.businessId, input.businessId)));
    await db.insert(auditLogs).values({ businessId: input.businessId, actorUserId: ctx.user.id, action: "media.deleted", entityType: "media_asset", entityId: String(asset.id) });
    return { success: true as const };
  }),

  archive: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), assetId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "media");
    const [asset] = await db.update(mediaAssets).set({ status: "archived", updatedAt: new Date() }).where(and(
      eq(mediaAssets.id, input.assetId), eq(mediaAssets.businessId, input.businessId), eq(mediaAssets.status, "active"),
    )).returning({ id: mediaAssets.id, fileName: mediaAssets.fileName });
    if (!asset) throw new TRPCError({ code: "NOT_FOUND", message: "Media asset not found." });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "media.archived",
      entityType: "media_asset", entityId: String(asset.id),
    });
    return { success: true as const };
  }),
});

export const workspaceRouter = router({
  search: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    query: z.string().trim().min(2).max(100),
  })).query(async ({ ctx, input }) => {
    const term = `%${input.query.replace(/[\\%_]/g, "\\$&")}%`;
    const results: Array<{ id: number; type: string; title: string; detail: string; href: string }> = [];
    try {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "products");
      const rows = await db.select({ id: products.id, name: products.name, sku: products.sku, status: products.status })
        .from(products).where(and(eq(products.businessId, input.businessId), ilike(products.name, term))).limit(6);
      results.push(...rows.map(row => ({ id: row.id, type: "Product", title: row.name, detail: row.sku || row.status, href: "/merchant?section=Products" })));
    } catch (error) { if (!(error instanceof TRPCError && error.code === "FORBIDDEN")) throw error; }
    try {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "orders");
      const rows = await db.select({ id: orders.id, orderNumber: orders.orderNumber, status: orders.status, total: orders.total })
        .from(orders).where(and(eq(orders.businessId, input.businessId), ilike(orders.orderNumber, term))).limit(6);
      results.push(...rows.map(row => ({ id: row.id, type: "Order", title: row.orderNumber, detail: `${row.status} · ₦${row.total}`, href: "/merchant?section=Orders" })));
    } catch (error) { if (!(error instanceof TRPCError && error.code === "FORBIDDEN")) throw error; }
    try {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "customers");
      const rows = await db.select({ id: customers.id, name: customers.name, email: customers.email, phone: customers.phone })
        .from(customers).where(and(eq(customers.businessId, input.businessId), ilike(customers.name, term))).limit(6);
      results.push(...rows.map(row => ({ id: row.id, type: "Customer", title: row.name, detail: row.email || row.phone || "Customer record", href: "/merchant?section=Customers" })));
    } catch (error) { if (!(error instanceof TRPCError && error.code === "FORBIDDEN")) throw error; }
    return results.slice(0, 12);
  }),
  notifications: protectedProcedure.input(businessIdInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "notifications");
    return db.select({ id: notifications.id, title: notifications.title, body: notifications.body, href: notifications.href, readAt: notifications.readAt, createdAt: notifications.createdAt })
      .from(notifications).where(and(eq(notifications.businessId, input.businessId), eq(notifications.userId, ctx.user.id)))
      .orderBy(desc(notifications.createdAt)).limit(30);
  }),
  markRead: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), notificationId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "notifications");
    await db.update(notifications).set({ readAt: new Date() }).where(and(
      eq(notifications.id, input.notificationId), eq(notifications.businessId, input.businessId), eq(notifications.userId, ctx.user.id),
    ));
    return { success: true as const };
  }),
  markAllRead: protectedProcedure.input(businessIdInput).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "notifications");
    await db.update(notifications).set({ readAt: new Date() }).where(and(
      eq(notifications.businessId, input.businessId), eq(notifications.userId, ctx.user.id), sql`${notifications.readAt} IS NULL`,
    ));
    return { success: true as const };
  }),
});
