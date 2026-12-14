import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  auditLogs, businesses, customers, deliveryQuotes, orderItems, orders, products,
  storefrontRevisions, storefrontSettings, type StorefrontConfig,
} from "../drizzle/schema";
import { getDb } from "./db";
import { buildOrderLineSnapshots } from "./orderLineItems";
import { assertBusinessAccess } from "./platformRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const defaultConfig = (name: string): StorefrontConfig => ({
  description: `Discover products and collections from ${name}.`,
  heroTitle: name,
  heroSubtitle: "Explore the latest collection and place an order directly with the business.",
  announcement: "Welcome to our store",
  primaryColor: "#F05D45",
  accentColor: "#1E3A32",
  heroImageUrl: null,
  logoUrl: null,
  aboutTitle: `About ${name}`,
  aboutBody: `Thank you for supporting ${name}. Contact the business for product questions, fulfilment and delivery details.`,
});

const configSchema = z.object({
  description: z.string().trim().max(1200),
  heroTitle: z.string().trim().min(2).max(160),
  heroSubtitle: z.string().trim().max(1200),
  announcement: z.string().trim().max(180),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  heroImageUrl: z.string().url().max(2048).nullable(),
  logoUrl: z.string().url().max(2048).nullable(),
  aboutTitle: z.string().trim().max(180),
  aboutBody: z.string().trim().max(3000),
});

const attempts = new Map<string, { count: number; resetAt: number }>();
function enforceCheckoutLimit(key: string) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + 60_000 });
  } else {
    if (current.count >= 8) {
      throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Too many order requests. Please wait a minute and try again." });
    }
    current.count += 1;
  }
  if (attempts.size > 10_000) {
    for (const [entry, window] of attempts) if (window.resetAt <= now) attempts.delete(entry);
  }
}

export const storefrontRouter = router({
  settings: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const [business] = await db.select({ name: businesses.name }).from(businesses)
      .where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
    const [settings] = await db.select().from(storefrontSettings)
      .where(eq(storefrontSettings.businessId, input.businessId)).limit(1);
    return {
      config: settings?.draftConfig ?? defaultConfig(business.name),
      isPublished: settings?.isPublished ?? false,
      publishedAt: settings?.publishedAt ?? null,
    };
  }),

  saveDraft: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    config: configSchema,
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    await db.insert(storefrontSettings).values({
      businessId: input.businessId, draftConfig: input.config, isPublished: false,
    }).onConflictDoUpdate({
      target: storefrontSettings.businessId,
      set: { draftConfig: input.config, updatedAt: new Date() },
    });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "storefront.draft_saved", entityType: "storefront",
    });
    return { success: true as const };
  }),

  publish: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    config: configSchema,
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    return db.transaction(async tx => {
      const [saved] = await tx.insert(storefrontSettings).values({
        businessId: input.businessId, draftConfig: input.config,
        publishedConfig: input.config, isPublished: true, publishedAt: new Date(),
      }).onConflictDoUpdate({
        target: storefrontSettings.businessId,
        set: {
          draftConfig: input.config, publishedConfig: input.config,
          isPublished: true, publishedAt: new Date(), updatedAt: new Date(),
        },
      }).returning({ businessId: storefrontSettings.businessId });
      const [latest] = await tx.select({ revision: storefrontRevisions.revision })
        .from(storefrontRevisions).where(eq(storefrontRevisions.businessId, input.businessId))
        .orderBy(desc(storefrontRevisions.revision)).limit(1);
      const revision = (latest?.revision ?? 0) + 1;
      await tx.insert(storefrontRevisions).values({
        businessId: input.businessId, revision, snapshot: input.config, createdByUserId: ctx.user.id,
      });
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "storefront.published", entityType: "storefront",
        metadata: { revision },
      });
      return { success: true as const, revision, businessId: saved.businessId };
    });
  }),

  revisions: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select({
      id: storefrontRevisions.id, revision: storefrontRevisions.revision,
      createdAt: storefrontRevisions.createdAt,
    }).from(storefrontRevisions).where(eq(storefrontRevisions.businessId, input.businessId))
      .orderBy(desc(storefrontRevisions.revision)).limit(30);
  }),

  restoreRevision: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), revisionId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    return db.transaction(async tx => {
      const [revision] = await tx.select().from(storefrontRevisions).where(and(
        eq(storefrontRevisions.id, input.revisionId),
        eq(storefrontRevisions.businessId, input.businessId),
      )).limit(1);
      if (!revision) throw new TRPCError({ code: "NOT_FOUND", message: "Storefront revision not found." });
      await tx.update(storefrontSettings).set({
        draftConfig: revision.snapshot, publishedConfig: revision.snapshot,
        isPublished: true, publishedAt: new Date(), updatedAt: new Date(),
      }).where(eq(storefrontSettings.businessId, input.businessId));
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "storefront.revision_restored", entityType: "storefront",
        metadata: { restoredRevision: revision.revision },
      });
      return { success: true as const, restoredRevision: revision.revision };
    });
  }),

  get: publicProcedure.input(z.object({
    slug: z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/),
  })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Storefronts are temporarily unavailable." });
    const [business] = await db.select({
      id: businesses.id, name: businesses.name, slug: businesses.slug,
      industryId: businesses.industryId, businessType: businesses.businessType,
      currency: businesses.currency,
    }).from(businesses).where(and(eq(businesses.slug, input.slug), eq(businesses.status, "active"))).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront could not be found." });
    const [settings] = await db.select({
      isPublished: storefrontSettings.isPublished,
      publishedConfig: storefrontSettings.publishedConfig,
    }).from(storefrontSettings).where(eq(storefrontSettings.businessId, business.id)).limit(1);
    if (!settings?.isPublished || !settings.publishedConfig) {
      throw new TRPCError({ code: "NOT_FOUND", message: "This business has not published its storefront yet." });
    }
    const catalogue = await db.select({
      id: products.id, name: products.name, sku: products.sku, category: products.category,
      description: products.description, price: products.price, stockQuantity: products.stockQuantity,
      weightGrams: products.weightGrams, options: products.options, images: products.images,
    }).from(products).where(and(
      eq(products.businessId, business.id), eq(products.status, "active"),
    )).orderBy(products.createdAt).limit(100);
    return { business, settings: settings.publishedConfig, products: catalogue };
  }),

  createOrder: publicProcedure.input(z.object({
    slug: z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/),
    customerName: z.string().trim().min(2).max(160),
    customerEmail: z.string().trim().email().max(320).optional().or(z.literal("")),
    customerPhone: z.string().trim().min(7).max(32),
    fulfillmentMethod: z.enum(["delivery", "pickup"]).default("delivery"),
    deliveryQuoteId: z.number().int().positive().optional(),
    shippingAddress: z.object({
      recipientName: z.string().trim().min(2).max(160),
      phone: z.string().trim().min(7).max(32),
      email: z.string().trim().email().max(320).nullable().optional(),
      address: z.string().trim().min(5).max(500),
      city: z.string().trim().min(2).max(120),
      state: z.string().trim().min(2).max(120),
      postalCode: z.string().trim().max(24).optional().default(""),
      country: z.literal("Nigeria").default("Nigeria"),
    }).optional(),
    deliveryInstructions: z.string().trim().max(1000).optional(),
    notes: z.string().trim().max(2000).optional(),
    items: z.array(z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(100),
      options: z.record(z.string().trim().min(1).max(40), z.string().trim().min(1).max(60)).optional(),
    })).min(1).max(30),
  }).superRefine((value, ctx) => {
    if (value.fulfillmentMethod === "delivery" && !value.deliveryQuoteId) {
      ctx.addIssue({ code: "custom", message: "Request and select a live delivery quote, or choose pickup.", path: ["deliveryQuoteId"] });
    }
    if (value.fulfillmentMethod === "pickup" && value.deliveryQuoteId) {
      ctx.addIssue({ code: "custom", message: "Pickup orders cannot include a delivery quote.", path: ["deliveryQuoteId"] });
    }
    const keys = value.items.map(item => item.productId + ":" + JSON.stringify(Object.entries(item.options ?? {}).sort(([a], [b]) => a.localeCompare(b))));
    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({ code: "custom", message: "Each product option combination can only appear once.", path: ["items"] });
    }
  })).mutation(async ({ ctx, input }) => {
    const ip = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
    enforceCheckoutLimit(ip);
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Orders are temporarily unavailable." });
    const [business] = await db.select({ id: businesses.id, name: businesses.name, currency: businesses.currency })
      .from(businesses).where(and(eq(businesses.slug, input.slug), eq(businesses.status, "active"))).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront could not be found." });
    const [settings] = await db.select({ isPublished: storefrontSettings.isPublished })
      .from(storefrontSettings).where(eq(storefrontSettings.businessId, business.id)).limit(1);
    if (!settings?.isPublished) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront is not accepting orders." });

    const orderNumber = `NS-${Date.now().toString(36).toUpperCase()}-${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
    const created = await db.transaction(async tx => {
      const uniqueProductIds = [...new Set(input.items.map(item => item.productId))];
      const productRows = await tx.select({
        id: products.id, name: products.name, sku: products.sku, price: products.price, status: products.status, stockQuantity: products.stockQuantity, options: products.options, weightGrams: products.weightGrams,
      }).from(products).where(and(
        eq(products.businessId, business.id),
        inArray(products.id, uniqueProductIds),
      ));
      if (productRows.length !== uniqueProductIds.length) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "One or more selected products are unavailable." });
      }
      const productById = new Map(productRows.map(product => [product.id, product]));
      const requestedByProduct = new Map<number, number>();
      for (const line of input.items) requestedByProduct.set(line.productId, (requestedByProduct.get(line.productId) ?? 0) + line.quantity);
      for (const [productId, quantity] of requestedByProduct) {
        const product = productById.get(productId);
        if (!product || product.stockQuantity < quantity) {
          throw new TRPCError({ code: "CONFLICT", message: "There is not enough stock for " + (product?.name ?? "one of your selected products") + "." });
        }
      }
      let snapshot: ReturnType<typeof buildOrderLineSnapshots>;
      try { snapshot = buildOrderLineSnapshots(productRows, input.items); }
      catch (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "The selected items are invalid." });
      }

      const email = input.customerEmail?.trim().toLowerCase() || null;
      const phone = input.customerPhone.trim();
      const existing = await tx.select({ id: customers.id }).from(customers).where(and(
        eq(customers.businessId, business.id),
        email ? or(eq(customers.email, email), eq(customers.phone, phone)) : eq(customers.phone, phone),
      )).limit(1);
      let customerId = existing[0]?.id;
      if (!customerId) {
        const [customer] = await tx.insert(customers).values({
          businessId: business.id, name: input.customerName.trim(), email, phone,
        }).returning({ id: customers.id });
        customerId = customer?.id;
      } else {
        await tx.update(customers).set({ name: input.customerName.trim(), ...(email ? { email } : {}), phone, updatedAt: new Date() })
          .where(and(eq(customers.id, customerId), eq(customers.businessId, business.id)));
      }
      if (!customerId) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer details could not be saved." });

      let quote: typeof deliveryQuotes.$inferSelect | undefined;
      if (input.fulfillmentMethod === "delivery" && input.deliveryQuoteId) {
        const [selectedQuote] = await tx.select().from(deliveryQuotes).where(and(
          eq(deliveryQuotes.id, input.deliveryQuoteId),
          eq(deliveryQuotes.businessId, business.id),
          eq(deliveryQuotes.status, "offered"),
        )).for("update").limit(1);
        if (!selectedQuote || selectedQuote.expiresAt <= new Date() || selectedQuote.orderId) {
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The delivery quote is missing, expired or already used. Request a fresh quote." });
        }
        quote = selectedQuote;
      }
      const deliveryFeeCents = quote ? Math.round(Number(quote.rateCardAmount) * 100) : 0;
      const totalCents = Math.round(Number(snapshot.subtotal) * 100) + deliveryFeeCents;
      const [order] = await tx.insert(orders).values({
        businessId: business.id, customerId, orderNumber,
        subtotal: snapshot.subtotal, deliveryFee: (deliveryFeeCents / 100).toFixed(2), total: (totalCents / 100).toFixed(2),
        fulfillmentMethod: input.fulfillmentMethod,
        shippingAddress: quote?.shippingAddress ?? null,
        deliveryInstructions: input.deliveryInstructions?.trim() || null,
        channel: "storefront", notes: input.notes?.trim() || null,
      }).returning({ id: orders.id, orderNumber: orders.orderNumber, total: orders.total, deliveryFee: orders.deliveryFee });
      if (!order) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Your order request could not be saved." });
      await tx.insert(orderItems).values(snapshot.items.map(item => ({ ...item, orderId: order.id })));
      if (quote) await tx.update(deliveryQuotes).set({ orderId: order.id, status: "selected" }).where(eq(deliveryQuotes.id, quote.id));
      await tx.insert(auditLogs).values({
        businessId: business.id, actorUserId: null, action: "storefront.order_requested",
        entityType: "order", entityId: String(order.id),
        metadata: { channel: "storefront", lineItemCount: snapshot.items.length },
      });
      return order;
    });

    return {
      success: true as const, orderNumber: created.orderNumber, total: created.total,
      businessName: business.name, paymentStatus: "unpaid" as const, deliveryFee: created.deliveryFee,
      message: input.fulfillmentMethod === "delivery" ? "Your order request has been sent to the business. The business will confirm delivery options and payment." : "Your pickup order request has been sent to the business. No payment was collected online.",
    };
  }),
});
