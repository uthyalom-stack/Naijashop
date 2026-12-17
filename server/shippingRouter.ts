import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, orderItems, orders, shipments } from "../drizzle/schema";
import { assertBusinessAccess } from "./platformRouter";
import { createShipbubbleLabel, listShipbubbleLabels, requestShipbubbleRates, validateShipbubbleAddress } from "./shipping/shipbubble";
import { protectedProcedure, router } from "./_core/trpc";

const businessOrder = z.object({ businessId: z.number().int().positive(), orderId: z.number().int().positive() });
const asObject = (value: unknown): Record<string, any> => value && typeof value === "object" ? value as Record<string, any> : {};
const asText = (value: unknown) => typeof value === "string" ? value : null;
const addressInput = z.object({
  name: z.string().trim().min(2).max(160), email: z.string().trim().email().max(320),
  phone: z.string().trim().min(7).max(32), address: z.string().trim().min(8).max(500),
  latitude: z.number().optional(), longitude: z.number().optional(),
});

export const shippingRouter = router({
  validateAddress: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), address: addressInput,
  })).mutation(async ({ ctx, input }) => {
    await assertBusinessAccess(input.businessId, ctx.user.id, true, "delivery");
    try { return await validateShipbubbleAddress(input.address); }
    catch (error) { throw new TRPCError({ code: "BAD_GATEWAY", message: error instanceof Error ? error.message : "Address validation failed." }); }
  }),

  quote: protectedProcedure.input(z.object({
    ...businessOrder.shape,
    senderAddressCode: z.number().int().positive(),
    recipientAddressCode: z.number().int().positive(),
    pickupDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    categoryId: z.number().int().positive(),
    packageDimension: z.object({ length: z.number().positive(), width: z.number().positive(), height: z.number().positive() }).default({ length: 20, width: 15, height: 10 }),
    serviceType: z.enum(["pickup", "dropoff"]).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "delivery");
    const [order] = await db.select().from(orders).where(and(eq(orders.id, input.orderId), eq(orders.businessId, input.businessId))).limit(1);
    if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    if (!order.shippingAddress || order.fulfillmentMethod !== "delivery") throw new TRPCError({ code: "BAD_REQUEST", message: "This order does not have a delivery address." });
    if (order.paymentStatus === "paid") throw new TRPCError({ code: "BAD_REQUEST", message: "Delivery pricing cannot change after payment has been collected." });
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, order.id));
    if (!items.length) throw new TRPCError({ code: "BAD_REQUEST", message: "Order has no shippable items." });
    const packageItems = items.map(item => ({
      name: item.productName, description: item.productName,
      unit_weight: String(Math.max(0.05, Number(item.weightGrams) / 1000)),
      unit_amount: String(Math.round(Number(item.unitPrice) * 100)),
      quantity: String(item.quantity),
    }));
    try {
      const data = asObject(await requestShipbubbleRates({
        sender_address_code: input.senderAddressCode,
        reciever_address_code: input.recipientAddressCode,
        pickup_date: input.pickupDate, category_id: input.categoryId,
        package_items: packageItems, package_dimension: input.packageDimension,
        ...(input.serviceType ? { service_type: input.serviceType } : {}),
        delivery_instructions: order.deliveryInstructions ?? undefined,
      }));
      const requestToken = asText(data.request_token);
      const couriers = Array.isArray(data.couriers) ? data.couriers : [];
      if (!requestToken || !couriers.length) throw new Error("Shipbubble returned no usable courier rates.");
      const saved = await db.insert(shipments).values({
        businessId: input.businessId, orderId: order.id, status: "quoted",
        requestToken, metadata: { couriers },
      }).returning({ id: shipments.id });
      return { shipmentId: saved[0]?.id, requestToken, couriers, cheapestCourier: data.cheapest_courier ?? null, fastestCourier: data.fastest_courier ?? null };
    } catch (error) {
      throw new TRPCError({ code: "BAD_GATEWAY", message: error instanceof Error ? error.message : "Could not retrieve delivery rates." });
    }
  }),

  book: protectedProcedure.input(z.object({
    ...businessOrder.shape, shipmentId: z.number().int().positive(),
    courierId: z.union([z.string().min(1), z.number()]), serviceCode: z.string().min(1).max(80),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "delivery");
    const [order] = await db.select().from(orders).where(and(eq(orders.id, input.orderId), eq(orders.businessId, input.businessId))).limit(1);
    if (!order) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found." });
    if (order.paymentStatus === "paid" || order.paymentStatus === "pending") throw new TRPCError({ code: "BAD_REQUEST", message: "Finish or cancel payment before booking delivery and changing the order total." });
    const [quote] = await db.select().from(shipments).where(and(
      eq(shipments.id, input.shipmentId), eq(shipments.orderId, order.id),
      eq(shipments.businessId, input.businessId), eq(shipments.status, "quoted"),
    )).limit(1);
    if (!quote?.requestToken) throw new TRPCError({ code: "NOT_FOUND", message: "A valid delivery quote was not found." });
    const rates = Array.isArray(asObject(quote.metadata).couriers) ? asObject(quote.metadata).couriers as Array<Record<string, any>> : [];
    const selected = rates.find(rate => String(rate.courier_id) === String(input.courierId) && rate.service_code === input.serviceCode);
    if (!selected) throw new TRPCError({ code: "BAD_REQUEST", message: "The selected courier is not part of this quote." });
    const fee = Number(selected.rate_card_amount ?? selected.total);
    if (!Number.isFinite(fee) || fee < 0) throw new TRPCError({ code: "BAD_REQUEST", message: "Courier returned an invalid delivery fee." });
    try {
      const data = asObject(await createShipbubbleLabel({
        request_token: quote.requestToken, courier_id: String(input.courierId), service_code: input.serviceCode,
      }));
      const courier = asObject(data.courier);
      const providerOrderId = asText(data.order_id);
      if (!providerOrderId) throw new Error("Shipbubble did not return a shipment reference.");
      const [saved] = await db.update(shipments).set({
        providerOrderId, courierId: String(input.courierId), serviceCode: input.serviceCode,
        courierName: asText(courier.name) ?? asText(selected.courier_name),
        trackingCode: asText(courier.tracking_code), trackingUrl: asText(data.tracking_url),
        waybillUrl: asText(data.waybill_document), shippingFee: fee.toFixed(2),
        status: asText(data.status) ?? "pending", metadata: { courier, providerResponse: data },
        updatedAt: new Date(),
      }).where(and(eq(shipments.id, quote.id), eq(shipments.status, "quoted"))).returning();
      if (!saved) throw new Error("This delivery quote has already been used.");
      await db.update(orders).set({
        deliveryFee: fee.toFixed(2), total: (Number(order.subtotal) + fee).toFixed(2),
        fulfillmentMethod: "delivery", updatedAt: new Date(),
      }).where(and(eq(orders.id, order.id), eq(orders.businessId, input.businessId)));
      await db.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "shipment.booked",
        entityType: "shipment", entityId: String(saved.id),
        metadata: { provider: "shipbubble", providerOrderId, courier: saved.courierName, fee },
      });
      return { shipment: saved, total: (Number(order.subtotal) + fee).toFixed(2) };
    } catch (error) {
      throw new TRPCError({ code: "BAD_GATEWAY", message: error instanceof Error ? error.message : "Shipment booking failed." });
    }
  }),

  list: protectedProcedure.input(z.object({ businessId: z.number().int().positive(), orderId: z.number().int().positive().optional() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "delivery");
    return db.select().from(shipments).where(and(
      eq(shipments.businessId, input.businessId),
      ...(input.orderId ? [eq(shipments.orderId, input.orderId)] : []),
    )).orderBy(desc(shipments.createdAt)).limit(100);
  }),

  syncTracking: protectedProcedure.input(businessOrder).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "delivery");
    const [shipment] = await db.select().from(shipments).where(and(
      eq(shipments.businessId, input.businessId), eq(shipments.orderId, input.orderId),
      eq(shipments.provider, "shipbubble"),
    )).orderBy(desc(shipments.createdAt)).limit(1);
    if (!shipment?.providerOrderId) throw new TRPCError({ code: "NOT_FOUND", message: "No booked shipment exists for this order." });
    try {
      const data = asObject(await listShipbubbleLabels());
      const rows = Array.isArray(data.results) ? data.results as Array<Record<string, any>> : [];
      const current = rows.find(row => row.order_id === shipment.providerOrderId);
      if (!current) throw new Error("Shipbubble has not returned this shipment yet.");
      const courier = asObject(current.courier);
      const [updated] = await db.update(shipments).set({
        status: asText(current.status) ?? shipment.status,
        trackingCode: asText(courier.tracking_code) ?? shipment.trackingCode,
        trackingUrl: asText(current.tracking_url) ?? shipment.trackingUrl,
        waybillUrl: asText(current.waybill_document) ?? shipment.waybillUrl,
        metadata: { ...asObject(shipment.metadata), latestTracking: current }, updatedAt: new Date(),
      }).where(eq(shipments.id, shipment.id)).returning();
      return updated;
    } catch (error) {
      throw new TRPCError({ code: "BAD_GATEWAY", message: error instanceof Error ? error.message : "Tracking refresh failed." });
    }
  }),
});
