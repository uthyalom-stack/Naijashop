import { createHash } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  auditLogs, businesses, deliveryAccounts, deliveryAddresses, deliveryQuotes,
  orders, products, shipments, storefrontSettings, type ShipbubbleAddress,
} from "../drizzle/schema";
import { getDb } from "./db";
import { assertBusinessAccess } from "./platformRouter";
import { decryptPaymentSecret, encryptPaymentSecret } from "./payments/paystack";
import { buildOrderLineSnapshots } from "./orderLineItems";
import {
  buildShipbubblePackageItems, createShipbubbleLabel, getLagosPickupDate,
  getShipbubbleBoxes, getShipbubbleCategories, getShipbubbleLabels,
  requestShipbubbleRates, validateShipbubbleAddress,
} from "./delivery/shipbubble";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const businessInput = z.object({ businessId: z.number().int().positive() });
const senderSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(7).max(32),
  address: z.string().trim().min(5).max(500),
  city: z.string().trim().min(2).max(120),
  state: z.string().trim().min(2).max(120),
  postalCode: z.string().trim().max(24).optional(),
});
const addressInput = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(320),
  phone: z.string().trim().min(7).max(32),
  address: z.string().trim().min(5).max(500),
  city: z.string().trim().min(2).max(120),
  state: z.string().trim().min(2).max(120),
  postalCode: z.string().trim().max(24).optional(),
});
const quoteAttempts = new Map<string, { count: number; resetAt: number }>();
function limitQuoteRequests(key: string) {
  const now = Date.now();
  const existing = quoteAttempts.get(key);
  if (!existing || existing.resetAt <= now) quoteAttempts.set(key, { count: 1, resetAt: now + 60_000 });
  else {
    if (existing.count >= 6) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Please wait before requesting more delivery quotes." });
    existing.count += 1;
  }
  if (quoteAttempts.size > 10_000) for (const [entry, value] of quoteAttempts) if (value.resetAt <= now) quoteAttempts.delete(entry);
}
function normalizedAddressHash(address: z.infer<typeof addressInput>) {
  return createHash("sha256").update([
    address.name, address.email.toLowerCase(), address.phone,
    address.address, address.city, address.state, address.postalCode ?? "", "Nigeria",
  ].map(value => value.trim().toLowerCase()).join("|")).digest("hex");
}
function toSavedAddress(input: z.infer<typeof addressInput>, validated: Awaited<ReturnType<typeof validateShipbubbleAddress>>): ShipbubbleAddress {
  return {
    name: input.name, email: input.email, phone: input.phone,
    address: input.address + ", " + input.city + ", " + input.state + ", Nigeria",
    formattedAddress: validated.formatted_address,
    city: validated.city, state: validated.state, postalCode: validated.postal_code ?? input.postalCode ?? "",
    country: "Nigeria", addressCode: validated.address_code,
  };
}
function apiError(error: unknown, fallback: string): never {
  throw new TRPCError({
    code: "PRECONDITION_FAILED",
    message: error instanceof Error ? error.message : fallback,
  });
}

export const deliveryRouter = router({
  settings: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const [account] = await db.select({
      mode: deliveryAccounts.mode, senderAddress: deliveryAccounts.senderAddress,
      packageCategoryId: deliveryAccounts.packageCategoryId,
      packageDimension: deliveryAccounts.packageDimension,
      enabled: deliveryAccounts.enabled, updatedAt: deliveryAccounts.updatedAt,
    }).from(deliveryAccounts).where(eq(deliveryAccounts.businessId, input.businessId)).limit(1);
    return account ? { configured: true, ...account } : { configured: false, mode: null, senderAddress: null, packageCategoryId: null, packageDimension: null, enabled: false, updatedAt: null };
  }),

  configure: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    apiKey: z.string().trim().min(20).max(200),
    sender: senderSchema,
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    const mode = input.apiKey.startsWith("sb_sandbox_") ? "test" : input.apiKey.startsWith("sb_prod_") ? "live" : null;
    if (!mode) throw new TRPCError({ code: "BAD_REQUEST", message: "Use a Shipbubble sandbox key (sb_sandbox_) or production key (sb_prod_)." });
    let encryptedApiKey: string;
    try { encryptedApiKey = encryptPaymentSecret(input.apiKey); }
    catch { throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Credential encryption is not configured. Set PAYMENT_ENCRYPTION_KEY on the server first." }); }

    let validated, categories, boxes;
    try {
      [validated, categories, boxes] = await Promise.all([
        validateShipbubbleAddress(input.apiKey, {
          name: input.sender.name, email: input.sender.email, phone: input.sender.phone,
          address: input.sender.address + ", " + input.sender.city + ", " + input.sender.state + ", Nigeria",
        }),
        getShipbubbleCategories(input.apiKey),
        getShipbubbleBoxes(input.apiKey),
      ]);
    } catch (error) { apiError(error, "Shipbubble could not validate the sender address or load package settings."); }
    if (!categories.length || !boxes.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Shipbubble did not return package categories and dimensions." });
    const [business] = await db.select({ industryId: businesses.industryId, businessType: businesses.businessType })
      .from(businesses).where(eq(businesses.id, input.businessId)).limit(1);
    const industry = (business?.businessType || business?.industryId || "").toLowerCase();
    const preferred = industry.includes("electronic") ? "electronic" : industry.includes("food") || industry.includes("restaurant") ? "food" : industry.includes("jewel") ? "jewelry" : industry.includes("accessor") ? "accessories" : "fashion";
    const category = categories.find(item => item.category.toLowerCase().includes(preferred)) ?? categories[0];
    const box = boxes.find(item => item.name.toLowerCase().includes("medium")) ?? boxes[0];
    const senderAddress = toSavedAddress(input.sender, validated);
    await db.insert(deliveryAccounts).values({
      businessId: input.businessId, encryptedApiKey, mode, senderAddress,
      packageCategoryId: category.category_id,
      packageDimension: { length: box.length, width: box.width, height: box.height, maxWeightKg: box.max_weight },
      enabled: true,
    }).onConflictDoUpdate({
      target: deliveryAccounts.businessId,
      set: {
        encryptedApiKey, mode, senderAddress, packageCategoryId: category.category_id,
        packageDimension: { length: box.length, width: box.width, height: box.height, maxWeightKg: box.max_weight },
        enabled: true, updatedAt: new Date(),
      },
    });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "delivery_account.configured", entityType: "delivery_account", entityId: "shipbubble",
      metadata: { provider: "shipbubble", mode, category: category.category, box: box.name },
    });
    return { success: true as const, mode, senderAddress, category, box };
  }),

  disable: protectedProcedure.input(businessInput).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    await db.update(deliveryAccounts).set({ enabled: false, updatedAt: new Date() })
      .where(eq(deliveryAccounts.businessId, input.businessId));
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "delivery_account.disabled", entityType: "delivery_account", entityId: "shipbubble",
    });
    return { success: true as const };
  }),

  packageOptions: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    const [account] = await db.select().from(deliveryAccounts).where(and(
      eq(deliveryAccounts.businessId, input.businessId), eq(deliveryAccounts.enabled, true),
    )).limit(1);
    if (!account) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Connect Shipbubble before loading package options." });
    let apiKey: string;
    try { apiKey = decryptPaymentSecret(account.encryptedApiKey); }
    catch { throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "The saved Shipbubble key could not be decrypted." }); }
    try {
      const [categories, boxes] = await Promise.all([getShipbubbleCategories(apiKey), getShipbubbleBoxes(apiKey)]);
      return { categories, boxes };
    } catch (error) { apiError(error, "Could not load Shipbubble package options."); }
  }),

  updatePackageSettings: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    categoryId: z.number().int().positive(),
    boxId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    const [account] = await db.select().from(deliveryAccounts).where(eq(deliveryAccounts.businessId, input.businessId)).limit(1);
    if (!account) throw new TRPCError({ code: "NOT_FOUND", message: "Connect Shipbubble first." });
    let apiKey: string;
    try { apiKey = decryptPaymentSecret(account.encryptedApiKey); }
    catch { throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "The saved Shipbubble key could not be decrypted." }); }
    let categories, boxes;
    try { [categories, boxes] = await Promise.all([getShipbubbleCategories(apiKey), getShipbubbleBoxes(apiKey)]); }
    catch (error) { apiError(error, "Could not verify the selected package settings."); }
    const category = categories.find(item => item.category_id === input.categoryId);
    const box = boxes.find(item => item.box_size_id === input.boxId);
    if (!category || !box) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a package category and box returned by Shipbubble." });
    await db.update(deliveryAccounts).set({
      packageCategoryId: category.category_id,
      packageDimension: { length: box.length, width: box.width, height: box.height },
      updatedAt: new Date(),
    }).where(eq(deliveryAccounts.businessId, input.businessId));
    return { success: true as const, category, box };
  }),

  quote: publicProcedure.input(z.object({
    slug: z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/),
    recipient: addressInput,
    deliveryInstructions: z.string().trim().max(1000).optional(),
    items: z.array(z.object({
      productId: z.number().int().positive(),
      quantity: z.number().int().min(1).max(100),
      options: z.record(z.string().trim().min(1).max(40), z.string().trim().min(1).max(60)).optional(),
    })).min(1).max(30),
  })).mutation(async ({ ctx, input }) => {
    limitQuoteRequests((ctx.req.ip || ctx.req.socket.remoteAddress || "unknown") + ":" + input.slug);
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Delivery quotes are temporarily unavailable." });
    const [business] = await db.select({ id: businesses.id, status: businesses.status })
      .from(businesses).where(and(eq(businesses.slug, input.slug), eq(businesses.status, "active"))).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront could not be found." });
    const [published] = await db.select({ isPublished: storefrontSettings.isPublished })
      .from(storefrontSettings).where(eq(storefrontSettings.businessId, business.id)).limit(1);
    if (!published?.isPublished) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront is not published." });
    const [account] = await db.select().from(deliveryAccounts).where(and(
      eq(deliveryAccounts.businessId, business.id), eq(deliveryAccounts.enabled, true),
    )).limit(1);
    if (!account) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "This business has not connected Shipbubble delivery yet. Choose pickup or contact the business." });
    let apiKey: string;
    try { apiKey = decryptPaymentSecret(account.encryptedApiKey); }
    catch { throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "The business delivery key could not be decrypted." }); }

    const uniqueProductIds = [...new Set(input.items.map(item => item.productId))];
    const productRows = await db.select({
      id: products.id, name: products.name, sku: products.sku, description: products.description,
      price: products.price, status: products.status, stockQuantity: products.stockQuantity,
      weightGrams: products.weightGrams, options: products.options,
    }).from(products).where(and(eq(products.businessId, business.id), inArray(products.id, uniqueProductIds)));
    if (productRows.length !== uniqueProductIds.length) throw new TRPCError({ code: "BAD_REQUEST", message: "One or more products are no longer available." });
    const byId = new Map(productRows.map(product => [product.id, product]));
    const requested = new Map<number, number>();
    for (const item of input.items) requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.quantity);
    for (const [productId, quantity] of requested) {
      const product = byId.get(productId);
      if (!product || product.status !== "active" || product.stockQuantity < quantity) {
        throw new TRPCError({ code: "CONFLICT", message: "There is not enough stock for " + (product?.name ?? "one of the selected products") + "." });
      }
    }
    let snapshots;
    try { snapshots = buildOrderLineSnapshots(productRows, input.items); }
    catch (error) { throw new TRPCError({ code: "BAD_REQUEST", message: error instanceof Error ? error.message : "The selected product options are invalid." }); }
    const packageItems = buildShipbubblePackageItems(snapshots.items.map(item => {
      const product = byId.get(item.productId)!;
      return { name: item.productName, description: product.description, price: item.unitPrice, weightGrams: item.weightGrams, quantity: item.quantity };
    }));
    const packageWeightGrams = snapshots.items.reduce((sum, item) => sum + item.weightGrams * item.quantity, 0);
    if (packageWeightGrams / 1000 > account.packageDimension.maxWeightKg) throw new TRPCError({ code: "BAD_REQUEST", message: "This package exceeds the configured box weight limit. Choose a larger box or split the order." });

    const hash = normalizedAddressHash(input.recipient);
    let [cached] = await db.select().from(deliveryAddresses).where(and(
      eq(deliveryAddresses.businessId, business.id), eq(deliveryAddresses.addressHash, hash),
    )).limit(1);
    if (!cached) {
      let validated;
      try {
        validated = await validateShipbubbleAddress(apiKey, {
          name: input.recipient.name, email: input.recipient.email, phone: input.recipient.phone,
          address: input.recipient.address + ", " + input.recipient.city + ", " + input.recipient.state + ", Nigeria",
        });
      } catch (error) { apiError(error, "Shipbubble could not validate this delivery address."); }
      const details = toSavedAddress(input.recipient, validated);
      await db.insert(deliveryAddresses).values({
        businessId: business.id, addressHash: hash, addressCode: validated.address_code, details,
      }).onConflictDoNothing({ target: [deliveryAddresses.businessId, deliveryAddresses.addressHash] });
      [cached] = await db.select().from(deliveryAddresses).where(and(
        eq(deliveryAddresses.businessId, business.id), eq(deliveryAddresses.addressHash, hash),
      )).limit(1);
    }
    if (!cached) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "The validated delivery address could not be saved." });

    let rateResult;
    try {
      rateResult = await requestShipbubbleRates(apiKey, {
        senderAddressCode: account.senderAddress.addressCode,
        receiverAddressCode: cached.addressCode,
        pickupDate: getLagosPickupDate(),
        categoryId: account.packageCategoryId,
        packageItems,
        dimension: account.packageDimension,
        deliveryInstructions: input.deliveryInstructions,
      });
    } catch (error) { apiError(error, "Shipbubble could not return delivery rates for this address."); }
    const validRates = rateResult.couriers.filter(rate =>
      Number.isFinite(Number(rate.rate_card_amount)) && Number(rate.rate_card_amount) > 0 &&
      Number.isFinite(Number(rate.total)) && Number(rate.total) >= 0 && rate.currency === "NGN",
    );
    if (!validRates.length) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "No couriers returned a valid NGN rate for this delivery address." });
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const saved = await db.insert(deliveryQuotes).values(validRates.map(rate => ({
      businessId: business.id, requestToken: rateResult.request_token,
      receiverAddressCode: cached.addressCode, shippingAddress: cached.details,
      courierId: String(rate.courier_id), serviceCode: rate.service_code,
      courierName: rate.courier_name, serviceType: rate.service_type,
      rateCardAmount: Number(rate.rate_card_amount).toFixed(2), walletAmount: Number(rate.total).toFixed(2),
      currency: rate.currency, pickupEta: rate.pickup_eta ?? null,
      deliveryEta: rate.delivery_eta ?? null, trackingLevel: rate.tracking_level ?? null,
      packageWeightGrams, expiresAt, status: "offered",
    }))).returning({
      id: deliveryQuotes.id, courierName: deliveryQuotes.courierName,
      serviceType: deliveryQuotes.serviceType, rateCardAmount: deliveryQuotes.rateCardAmount,
      currency: deliveryQuotes.currency, pickupEta: deliveryQuotes.pickupEta,
      deliveryEta: deliveryQuotes.deliveryEta, trackingLevel: deliveryQuotes.trackingLevel,
    });
    return {
      quotes: saved.map(quote => ({
        id: quote.id, courierName: quote.courierName, serviceType: quote.serviceType,
        amount: quote.rateCardAmount, currency: quote.currency,
        pickupEta: quote.pickupEta, deliveryEta: quote.deliveryEta, trackingLevel: quote.trackingLevel,
      })),
      address: cached.details.formattedAddress ?? cached.details.address,
      packageWeightGrams,
      expiresAt,
    };
  }),

  shipments: protectedProcedure.input(businessInput).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id);
    return db.select().from(shipments).where(eq(shipments.businessId, input.businessId))
      .orderBy(desc(shipments.createdAt)).limit(100);
  }),

  createShipment: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), orderId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    const [order] = await db.select().from(orders).where(and(
      eq(orders.id, input.orderId), eq(orders.businessId, input.businessId),
    )).limit(1);
    if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    if (order.fulfillmentMethod !== "delivery" || !order.shippingAddress) throw new TRPCError({ code: "BAD_REQUEST", message: "Only delivery orders can create a shipment." });
    if (order.paymentStatus !== "paid") throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Collect and verify payment before booking a courier. Cash-on-delivery labels are not enabled." });
    const [existing] = await db.select().from(shipments).where(eq(shipments.orderId, order.id)).limit(1);
    if (existing) return existing;
    const [quote] = await db.select().from(deliveryQuotes).where(and(
      eq(deliveryQuotes.orderId, order.id), eq(deliveryQuotes.businessId, input.businessId),
      eq(deliveryQuotes.status, "selected"),
    )).limit(1);
    if (!quote || quote.expiresAt <= new Date()) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "The selected delivery quote is missing or expired. Request a new quote." });
    const [account] = await db.select().from(deliveryAccounts).where(and(
      eq(deliveryAccounts.businessId, input.businessId), eq(deliveryAccounts.enabled, true),
    )).limit(1);
    if (!account) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Connect Shipbubble before booking a shipment." });
    let apiKey: string;
    try { apiKey = decryptPaymentSecret(account.encryptedApiKey); }
    catch { throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "The saved Shipbubble key could not be decrypted." }); }
    let label;
    try {
      label = await createShipbubbleLabel(apiKey, {
        requestToken: quote.requestToken, serviceCode: quote.serviceCode, courierId: quote.courierId,
      });
    } catch (error) { apiError(error, "Shipbubble could not create the shipment label."); }
    if (!label.order_id) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Shipbubble did not return a shipment ID." });
    const [created] = await db.insert(shipments).values({
      businessId: input.businessId, orderId: order.id, quoteId: quote.id,
      providerOrderId: label.order_id, courierName: label.courier?.name ?? quote.courierName,
      trackingCode: label.courier?.tracking_code ?? null, trackingUrl: label.tracking_url ?? null,
      waybillUrl: label.waybill_document ?? null, status: label.status || "pending",
      shippingFee: Number(label.payment?.shipping_fee ?? quote.walletAmount).toFixed(2),
    }).returning();
    await db.update(deliveryQuotes).set({ status: "used" }).where(eq(deliveryQuotes.id, quote.id));
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "shipment.created", entityType: "shipment", entityId: String(created.id),
      metadata: { orderId: order.id, providerOrderId: label.order_id, courier: created.courierName },
    });
    return created;
  }),

  syncShipment: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), shipmentId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true);
    const [shipment] = await db.select().from(shipments).where(and(
      eq(shipments.id, input.shipmentId), eq(shipments.businessId, input.businessId),
    )).limit(1);
    if (!shipment) throw new TRPCError({ code: "NOT_FOUND", message: "Shipment not found." });
    const [account] = await db.select().from(deliveryAccounts).where(eq(deliveryAccounts.businessId, input.businessId)).limit(1);
    if (!account) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Shipbubble account is not connected." });
    let apiKey: string;
    try { apiKey = decryptPaymentSecret(account.encryptedApiKey); }
    catch { throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "The saved Shipbubble key could not be decrypted." }); }
    let page = 1, latest: Awaited<ReturnType<typeof getShipbubbleLabels>>["results"][number] | undefined;
    try {
      for (; page <= 5 && !latest; page++) {
        const response = await getShipbubbleLabels(apiKey, page, 100);
        latest = response.results.find(item => item.order_id === shipment.providerOrderId);
        if (!response.pagination || !("next" in response.pagination) || !response.pagination.next) break;
      }
    } catch (error) { apiError(error, "Could not refresh Shipbubble tracking."); }
    if (!latest) throw new TRPCError({ code: "NOT_FOUND", message: "Shipbubble has not returned this shipment in the latest five pages." });
    const updated = await db.update(shipments).set({
      status: latest.status || shipment.status,
      trackingCode: latest.courier?.tracking_code ?? shipment.trackingCode,
      trackingUrl: latest.tracking_url ?? shipment.trackingUrl,
      waybillUrl: latest.waybill_document ?? shipment.waybillUrl,
      events: latest.events ?? shipment.events,
      lastSyncedAt: new Date(), updatedAt: new Date(),
    }).where(eq(shipments.id, shipment.id)).returning();
    return updated[0];
  }),
});
