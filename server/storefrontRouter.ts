import { randomUUID } from "node:crypto";
import { and, eq, inArray, or } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, businesses, customers, orderItems, orders, products } from "../drizzle/schema";
import { getDb } from "./db";
import { buildOrderLineSnapshots } from "./orderLineItems";
import { publicProcedure, router } from "./_core/trpc";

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
    const catalogue = await db.select({
      id: products.id, name: products.name, sku: products.sku, category: products.category,
      description: products.description, price: products.price, stockQuantity: products.stockQuantity,
      images: products.images,
    }).from(products).where(and(
      eq(products.businessId, business.id), eq(products.status, "active"),
    )).orderBy(products.createdAt).limit(100);
    return { business, products: catalogue };
  }),

  createOrder: publicProcedure.input(z.object({
    slug: z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/),
    customerName: z.string().trim().min(2).max(160),
    customerEmail: z.string().trim().email().max(320).optional().or(z.literal("")),
    customerPhone: z.string().trim().min(7).max(32),
    notes: z.string().trim().max(2000).optional(),
    items: z.array(z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(100),
    })).min(1).max(30),
  }).superRefine((value, ctx) => {
    if (new Set(value.items.map(item => item.productId)).size !== value.items.length) {
      ctx.addIssue({ code: "custom", message: "Each product can only appear once. Update its quantity instead.", path: ["items"] });
    }
  })).mutation(async ({ ctx, input }) => {
    const ip = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
    enforceCheckoutLimit(ip);
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Orders are temporarily unavailable." });
    const [business] = await db.select({ id: businesses.id, name: businesses.name, currency: businesses.currency })
      .from(businesses).where(and(eq(businesses.slug, input.slug), eq(businesses.status, "active"))).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront could not be found." });

    const orderNumber = `NS-${Date.now().toString(36).toUpperCase()}-${randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
    const created = await db.transaction(async tx => {
      const productRows = await tx.select({
        id: products.id, name: products.name, sku: products.sku, price: products.price, status: products.status,
      }).from(products).where(and(
        eq(products.businessId, business.id),
        inArray(products.id, input.items.map(item => item.productId)),
      ));
      if (productRows.length !== input.items.length) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "One or more selected products are unavailable." });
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
          businessId: business.id, name: input.customerName.trim(),
          email, phone,
        }).returning({ id: customers.id });
        customerId = customer?.id;
      } else {
        await tx.update(customers).set({ name: input.customerName.trim(), ...(email ? { email } : {}), phone, updatedAt: new Date() })
          .where(and(eq(customers.id, customerId), eq(customers.businessId, business.id)));
      }
      if (!customerId) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Customer details could not be saved." });

      const [order] = await tx.insert(orders).values({
        businessId: business.id, customerId, orderNumber,
        subtotal: snapshot.subtotal, deliveryFee: "0.00", total: snapshot.subtotal,
        channel: "storefront", notes: input.notes?.trim() || null,
      }).returning({ id: orders.id, orderNumber: orders.orderNumber, total: orders.total });
      if (!order) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Your order request could not be saved." });
      await tx.insert(orderItems).values(snapshot.items.map(item => ({ ...item, orderId: order.id })));
      await tx.insert(auditLogs).values({
        businessId: business.id, actorUserId: null, action: "storefront.order_requested",
        entityType: "order", entityId: String(order.id),
        metadata: { channel: "storefront", lineItemCount: snapshot.items.length },
      });
      return order;
    });

    return {
      success: true as const,
      orderNumber: created.orderNumber,
      total: created.total,
      businessName: business.name,
      paymentStatus: "unpaid" as const,
      message: "Your order request has been sent to the business. No payment was collected online.",
    };
  }),
});
