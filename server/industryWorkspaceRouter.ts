import { and, asc, count, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { auditLogs, bookings, businessRecords, businessStaff, businesses, customers, industryDirectory, orderItems, orders, products, services } from "../drizzle/schema";
import { assertBusinessAccess } from "./platformRouter";
import { protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import {
  findIndustryModule,
  resolveIndustryModules,
  type IndustryField,
  type IndustryModuleDefinition,
  type IndustryModuleSummary,
} from "../shared/industryModules";

const workingHoursSchema = z.record(z.string().regex(/^(mon|tue|wed|thu|fri|sat|sun)$/), z.object({
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  closed: z.boolean().optional(),
})).refine(value => Object.values(value).every(day => day.closed || day.end > day.start), { message: "Working hours must end after they start." });

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Business database is not configured." });
  return db;
}

async function loadIndustryContext(businessId: number, userId: number, write = false) {
  const db = await assertBusinessAccess(businessId, userId, write, "industry");
  const [business] = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
  const [industry] = await db.select().from(industryDirectory).where(eq(industryDirectory.slug, business.industryId)).limit(1);
  if (!industry) throw new TRPCError({ code: "NOT_FOUND", message: "The business category for this workspace is no longer available." });
  const modules = resolveIndustryModules({
    slug: industry.slug, name: industry.name, group: industry.groupName, modules: industry.modules,
  });
  return { db, business, industry, modules };
}

function getRecordModule(modules: IndustryModuleDefinition[], moduleKey: string) {
  const module = modules.find(item => item.key === moduleKey);
  if (!module) throw new TRPCError({ code: "BAD_REQUEST", message: "That module is not available for this business category." });
  if (!["records", "enquiries", "content"].includes(module.kind)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "This module is managed through its dedicated business records." });
  }
  return module;
}

function validateFieldValue(field: IndustryField, value: unknown): unknown {
  if (value === undefined || value === null || value === "") return undefined;
  switch (field.type) {
    case "number":
    case "currency": {
      const parsed = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(parsed)) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be a number.` });
      if (field.min !== undefined && parsed < field.min) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be at least ${field.min}.` });
      if (field.max !== undefined && parsed > field.max) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be at most ${field.max}.` });
      return parsed;
    }
    case "boolean":
      if (typeof value !== "boolean") throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be true or false.` });
      return value;
    case "select": {
      const allowed = field.options?.map(item => item.value) ?? [];
      if (!allowed.includes(String(value))) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} is not a valid option.` });
      return String(value);
    }
    case "date":
    case "datetime": {
      const date = new Date(String(value));
      if (Number.isNaN(date.getTime())) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be a valid date.` });
      return date.toISOString();
    }
    case "email": {
      const email = String(value).trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be a valid email address.` });
      return email;
    }
    case "phone": {
      const phone = String(value).trim().replace(/[^\d+]/g, "");
      if (phone.replace(/\D/g, "").length < 7 || phone.replace(/\D/g, "").length > 15) throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be a valid phone number.` });
      return phone;
    }
    case "url": {
      try { new URL(String(value)); } catch { throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} must be a valid URL.` }); }
      return String(value).trim();
    }
    default:
      return String(value).trim();
  }
}

function normalizeData(module: IndustryModuleDefinition, raw: Record<string, unknown> | undefined, existing?: Record<string, unknown>) {
  const result: Record<string, unknown> = { ...(existing ?? {}) };
  for (const field of module.fields) {
    const value = raw?.[field.key];
    if (value === undefined) continue;
    if (value === null || value === "") {
      delete result[field.key];
      continue;
    }
    result[field.key] = validateFieldValue(field, value);
  }
  for (const field of module.fields) {
    if (field.required && !result[field.key]) {
      throw new TRPCError({ code: "BAD_REQUEST", message: `${field.label} is required.` });
    }
  }
  return result;
}

function ensureStatus(module: IndustryModuleDefinition, status: string) {
  if (!module.statuses.some(item => item.value === status)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a valid status for this module." });
  }
}

function reference(module: IndustryModuleDefinition) {
  return `${module.key.slice(0, 6).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;
}

async function summarizeModule(db: Awaited<ReturnType<typeof database>>, businessId: number, module: IndustryModuleDefinition): Promise<IndustryModuleSummary> {
  if (module.kind === "catalogue") {
    const [row] = await db.select({
      total: count(),
      active: sql<number>`count(*) filter (where ${products.status} = 'active')`,
      value: sql<number>`coalesce(sum(${products.price} * ${products.stockQuantity}), 0)`,
    }).from(products).where(eq(products.businessId, businessId));
    return { key: module.key, label: module.label, kind: module.kind, total: Number(row?.total ?? 0), active: Number(row?.active ?? 0), completed: 0, upcoming: 0, amountTotal: Number(row?.value ?? 0) };
  }
  if (module.kind === "inventory") {
    const [row] = await db.select({
      total: count(),
      active: sql<number>`count(*) filter (where ${products.stockQuantity} <= 5)`,
      value: sql<number>`coalesce(sum(${products.price} * ${products.stockQuantity}), 0)`,
    }).from(products).where(eq(products.businessId, businessId));
    return { key: module.key, label: module.label, kind: module.kind, total: Number(row?.total ?? 0), active: Number(row?.active ?? 0), completed: 0, upcoming: 0, amountTotal: Number(row?.value ?? 0) };
  }
  if (module.kind === "services") {
    const [row] = await db.select({
      total: count(),
      active: sql<number>`count(*) filter (where ${services.active} = true)`,
      value: sql<number>`coalesce(sum(${services.price}), 0)`,
    }).from(services).where(eq(services.businessId, businessId));
    return { key: module.key, label: module.label, kind: module.kind, total: Number(row?.total ?? 0), active: Number(row?.active ?? 0), completed: 0, upcoming: 0, amountTotal: Number(row?.value ?? 0) };
  }
  if (module.kind === "staff") {
    const [row] = await db.select({
      total: count(),
      active: sql<number>`count(*) filter (where ${businessStaff.active} = true)`,
    }).from(businessStaff).where(eq(businessStaff.businessId, businessId));
    return { key: module.key, label: module.label, kind: module.kind, total: Number(row?.total ?? 0), active: Number(row?.active ?? 0), completed: 0, upcoming: 0, amountTotal: 0 };
  }
  if (module.kind === "orders") {
    const [row] = await db.select({
      total: count(),
      completed: sql<number>`count(*) filter (where ${orders.status} = 'delivered')`,
      active: sql<number>`count(*) filter (where ${orders.status} not in ('delivered','cancelled'))`,
      value: sql<number>`coalesce(sum(${orders.total}), 0)`,
    }).from(orders).where(eq(orders.businessId, businessId));
    return { key: module.key, label: module.label, kind: module.kind, total: Number(row?.total ?? 0), active: Number(row?.active ?? 0), completed: Number(row?.completed ?? 0), upcoming: 0, amountTotal: Number(row?.value ?? 0) };
  }
  if (module.kind === "appointments") {
    const [row] = await db.select({
      total: count(),
      upcoming: sql<number>`count(*) filter (where ${bookings.startsAt} >= now())`,
      completed: sql<number>`count(*) filter (where ${bookings.status} = 'completed')`,
    }).from(bookings).where(eq(bookings.businessId, businessId));
    return { key: module.key, label: module.label, kind: module.kind, total: Number(row?.total ?? 0), active: Number(row?.upcoming ?? 0), completed: Number(row?.completed ?? 0), upcoming: Number(row?.upcoming ?? 0), amountTotal: 0 };
  }
  const [row] = await db.select({
    total: count(),
    completed: sql<number>`count(*) filter (where ${businessRecords.status} in ('completed','delivered','won','published','received','resolved','checked_out','archived'))`,
    published: sql<number>`count(*) filter (where ${businessRecords.status} = 'published')`,
    upcoming: sql<number>`count(*) filter (where ${businessRecords.startAt} >= now())`,
    value: sql<number>`coalesce(sum(${businessRecords.amount}), 0)`,
  }).from(businessRecords).where(and(eq(businessRecords.businessId, businessId), eq(businessRecords.module, module.key)));
  const total = Number(row?.total ?? 0);
  const completed = Number(row?.completed ?? 0);
  const published = Number(row?.published ?? 0);
  return {
    key: module.key, label: module.label, kind: module.kind, total,
    active: module.kind === "content" ? published : Math.max(0, total - completed), completed,
    upcoming: Number(row?.upcoming ?? 0), amountTotal: Number(row?.value ?? 0),
  };
}

export const industryWorkspaceRouter = router({
  workspace: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const { db, business, industry, modules } = await loadIndustryContext(input.businessId, ctx.user.id);
    const summaries = await Promise.all(modules.map(module => summarizeModule(db, input.businessId, module)));
    const [recentOrders, recentBookings, recentEnquiries, staff] = await Promise.all([
      db.select({ id: orders.id, number: orders.orderNumber, status: orders.status, total: orders.total, createdAt: orders.createdAt })
        .from(orders).where(eq(orders.businessId, input.businessId)).orderBy(desc(orders.createdAt)).limit(5),
      db.select({ id: bookings.id, number: bookings.bookingNumber, status: bookings.status, startsAt: bookings.startsAt, contactName: bookings.contactName })
        .from(bookings).where(eq(bookings.businessId, input.businessId)).orderBy(desc(bookings.startsAt)).limit(5),
      db.select({ id: businessRecords.id, title: businessRecords.title, status: businessRecords.status, module: businessRecords.module, createdAt: businessRecords.createdAt })
        .from(businessRecords).where(eq(businessRecords.businessId, input.businessId)).orderBy(desc(businessRecords.createdAt)).limit(5),
      db.select().from(businessStaff).where(eq(businessStaff.businessId, input.businessId)).orderBy(asc(businessStaff.name)),
    ]);
    const [productCount] = await db.select({ value: count() }).from(products).where(eq(products.businessId, input.businessId));
    const [serviceCount] = await db.select({ value: count() }).from(services).where(eq(services.businessId, input.businessId));
    const [customerCount] = await db.select({ value: count() }).from(customers).where(eq(customers.businessId, input.businessId));
    return {
      business: {
        id: business.id, name: business.name, slug: business.slug, industryId: business.industryId,
        businessType: business.businessType, currency: business.currency, timezone: business.timezone,
      },
      industry: { slug: industry.slug, name: industry.name, group: industry.groupName, description: industry.description },
      modules: modules.map(module => ({ ...module, summary: summaries.find(item => item.key === module.key)! })),
      counts: {
        products: Number(productCount?.value ?? 0), services: Number(serviceCount?.value ?? 0),
        customers: Number(customerCount?.value ?? 0), staff: staff.length,
      },
      recent: { orders: recentOrders, bookings: recentBookings, enquiries: recentEnquiries },
      staff,
    };
  }),

  list: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    moduleKey: z.string().trim().min(1).max(80),
    search: z.string().trim().max(120).optional(),
    status: z.string().trim().max(32).optional(),
    limit: z.number().int().min(1).max(200).default(100),
  })).query(async ({ ctx, input }) => {
    const { db, modules } = await loadIndustryContext(input.businessId, ctx.user.id);
    const module = getRecordModule(modules, input.moduleKey);
    const conditions = [eq(businessRecords.businessId, input.businessId), eq(businessRecords.module, module.key)];
    if (input.status) conditions.push(eq(businessRecords.status, input.status));
    if (input.search) {
      const term = `%${input.search}%`;
      conditions.push(or(ilike(businessRecords.title, term), ilike(businessRecords.subtitle, term), ilike(businessRecords.reference, term))!);
    }
    const rows = await db.select().from(businessRecords).where(and(...conditions))
      .orderBy(desc(businessRecords.createdAt)).limit(input.limit);
    return rows;
  }),

  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    moduleKey: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(200),
    subtitle: z.string().trim().max(240).optional().nullable(),
    status: z.string().trim().min(1).max(32).optional(),
    amount: z.number().finite().min(0).max(9_999_999_999_999).optional().nullable(),
    startAt: z.coerce.date().optional().nullable(),
    endAt: z.coerce.date().optional().nullable(),
    data: z.record(z.string(), z.unknown()).optional(),
  })).mutation(async ({ ctx, input }) => {
    const { db, modules } = await loadIndustryContext(input.businessId, ctx.user.id, true);
    const module = getRecordModule(modules, input.moduleKey);
    const status = input.status ?? module.statuses[0]?.value ?? "draft";
    ensureStatus(module, status);
    if (input.endAt && input.startAt && input.endAt < input.startAt) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "The end date must be after the start date." });
    }
    const data = normalizeData(module, input.data);
    const [created] = await db.insert(businessRecords).values({
      businessId: input.businessId, module: module.key, recordType: module.recordType,
      reference: reference(module), title: input.title, subtitle: input.subtitle?.trim() || null,
      status, amount: input.amount !== undefined && input.amount !== null ? input.amount.toFixed(2) : null,
      startAt: input.startAt ?? null, endAt: input.endAt ?? null, data,
      createdByUserId: ctx.user.id,
    }).returning();
    if (!created) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "The record could not be saved." });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "industry.record_created",
      entityType: module.recordType, entityId: String(created.id), metadata: { module: module.key, title: created.title },
    });
    return created;
  }),

  update: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    recordId: z.number().int().positive(),
    title: z.string().trim().min(1).max(200),
    subtitle: z.string().trim().max(240).optional().nullable(),
    status: z.string().trim().min(1).max(32),
    amount: z.number().finite().min(0).max(9_999_999_999_999).optional().nullable(),
    startAt: z.coerce.date().optional().nullable(),
    endAt: z.coerce.date().optional().nullable(),
    data: z.record(z.string(), z.unknown()).optional(),
  })).mutation(async ({ ctx, input }) => {
    const { db, modules } = await loadIndustryContext(input.businessId, ctx.user.id, true);
    const [existing] = await db.select().from(businessRecords).where(and(
      eq(businessRecords.id, input.recordId), eq(businessRecords.businessId, input.businessId),
    )).limit(1);
    if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Record not found in this business." });
    const module = findIndustryModule({
      slug: "", name: "", group: "", modules: [existing.module],
    }, existing.module) ?? modules.find(item => item.key === existing.module);
    if (!module) throw new TRPCError({ code: "NOT_FOUND", message: "The module for this record is no longer available." });
    ensureStatus(module, input.status);
    if (input.endAt && input.startAt && input.endAt < input.startAt) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "The end date must be after the start date." });
    }
    const data = normalizeData(module, input.data, existing.data);
    const [updated] = await db.update(businessRecords).set({
      title: input.title, subtitle: input.subtitle?.trim() || null, status: input.status,
      amount: input.amount !== undefined && input.amount !== null ? input.amount.toFixed(2) : null,
      startAt: input.startAt ?? null, endAt: input.endAt ?? null, data, updatedAt: new Date(),
    }).where(and(eq(businessRecords.id, input.recordId), eq(businessRecords.businessId, input.businessId))).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Record could not be updated." });
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "industry.record_updated",
      entityType: updated.recordType, entityId: String(updated.id),
      metadata: { module: updated.module, previousStatus: existing.status, status: updated.status },
    });
    return updated;
  }),

  updateStatus: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    recordId: z.number().int().positive(),
    status: z.string().trim().min(1).max(32),
  })).mutation(async ({ ctx, input }) => {
    const { db, modules } = await loadIndustryContext(input.businessId, ctx.user.id, true);
    const [existing] = await db.select().from(businessRecords).where(and(
      eq(businessRecords.id, input.recordId), eq(businessRecords.businessId, input.businessId),
    )).limit(1);
    if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Record not found in this business." });
    const module = modules.find(item => item.key === existing.module)
      ?? findIndustryModule({ slug: "", name: "", group: "", modules: [existing.module] }, existing.module);
    if (!module) throw new TRPCError({ code: "NOT_FOUND", message: "The module for this record is no longer available." });
    ensureStatus(module, input.status);
    const [updated] = await db.update(businessRecords).set({ status: input.status, updatedAt: new Date() })
      .where(and(eq(businessRecords.id, input.recordId), eq(businessRecords.businessId, input.businessId))).returning();
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "industry.record_status_changed",
      entityType: existing.recordType, entityId: String(existing.id),
      metadata: { module: existing.module, from: existing.status, to: input.status },
    });
    return updated;
  }),

  remove: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    recordId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const { db } = await loadIndustryContext(input.businessId, ctx.user.id, true);
    const [existing] = await db.select().from(businessRecords).where(and(
      eq(businessRecords.id, input.recordId), eq(businessRecords.businessId, input.businessId),
    )).limit(1);
    if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Record not found in this business." });
    await db.delete(businessRecords).where(and(
      eq(businessRecords.id, input.recordId), eq(businessRecords.businessId, input.businessId),
    ));
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id, action: "industry.record_deleted",
      entityType: existing.recordType, entityId: String(existing.id),
      metadata: { module: existing.module, title: existing.title },
    });
    return { success: true as const };
  }),

  staff: router({
    list: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "industry");
      return db.select().from(businessStaff).where(eq(businessStaff.businessId, input.businessId)).orderBy(asc(businessStaff.name));
    }),
    create: protectedProcedure.input(z.object({
      businessId: z.number().int().positive(),
      name: z.string().trim().min(2).max(160),
      role: z.string().trim().max(80).default("staff"),
      email: z.string().trim().email().max(320).optional().nullable(),
      phone: z.string().trim().max(32).optional().nullable(),
      specialties: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
      workingHours: workingHoursSchema.default({}),
      active: z.boolean().default(true),
    })).mutation(async ({ ctx, input }) => {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "industry");
      const [created] = await db.insert(businessStaff).values({
        businessId: input.businessId, name: input.name, role: input.role,
        email: input.email?.trim() || null, phone: input.phone?.trim() || null,
        specialties: input.specialties, workingHours: input.workingHours, active: input.active,
      }).returning();
      if (!created) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Staff member could not be added." });
      await db.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "staff.created",
        entityType: "staff", entityId: String(created.id), metadata: { name: created.name, role: created.role },
      });
      return created;
    }),
    update: protectedProcedure.input(z.object({
      businessId: z.number().int().positive(),
      staffId: z.number().int().positive(),
      name: z.string().trim().min(2).max(160),
      role: z.string().trim().max(80),
      email: z.string().trim().email().max(320).optional().nullable(),
      phone: z.string().trim().max(32).optional().nullable(),
      specialties: z.array(z.string().trim().min(1).max(80)).max(20),
      workingHours: workingHoursSchema.default({}),
      active: z.boolean(),
    })).mutation(async ({ ctx, input }) => {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "industry");
      const [updated] = await db.update(businessStaff).set({
        name: input.name, role: input.role, email: input.email?.trim() || null, phone: input.phone?.trim() || null,
        specialties: input.specialties, workingHours: input.workingHours, active: input.active, updatedAt: new Date(),
      }).where(and(eq(businessStaff.id, input.staffId), eq(businessStaff.businessId, input.businessId))).returning();
      if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Staff member not found in this business." });
      await db.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "staff.updated",
        entityType: "staff", entityId: String(updated.id), metadata: { name: updated.name, active: updated.active },
      });
      return updated;
    }),
    remove: protectedProcedure.input(z.object({
      businessId: z.number().int().positive(),
      staffId: z.number().int().positive(),
    })).mutation(async ({ ctx, input }) => {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "industry");
      const [existing] = await db.select().from(businessStaff).where(and(
        eq(businessStaff.id, input.staffId), eq(businessStaff.businessId, input.businessId),
      )).limit(1);
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Staff member not found in this business." });
      await db.delete(businessStaff).where(and(eq(businessStaff.id, input.staffId), eq(businessStaff.businessId, input.businessId)));
      await db.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id, action: "staff.deleted",
        entityType: "staff", entityId: String(existing.id), metadata: { name: existing.name },
      });
      return { success: true as const };
    }),
  }),

  appointments: router({
    list: protectedProcedure.input(z.object({
      businessId: z.number().int().positive(),
      from: z.coerce.date().optional(),
      to: z.coerce.date().optional(),
    })).query(async ({ ctx, input }) => {
      const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "bookings");
      const conditions = [eq(bookings.businessId, input.businessId)];
      if (input.from) conditions.push(gte(bookings.startsAt, input.from));
      if (input.to) conditions.push(lte(bookings.startsAt, input.to));
      const rows = await db.select().from(bookings).where(and(...conditions)).orderBy(asc(bookings.startsAt)).limit(300);
      const serviceRows = await db.select().from(services).where(eq(services.businessId, input.businessId));
      const staffRows = await db.select().from(businessStaff).where(eq(businessStaff.businessId, input.businessId));
      return rows.map(row => ({
        ...row,
        serviceName: serviceRows.find(service => service.id === row.serviceId)?.name ?? null,
        staffName: staffRows.find(staff => staff.id === row.staffId)?.name ?? null,
      }));
    }),
  }),
});

export type IndustryWorkspaceRouter = typeof industryWorkspaceRouter;
