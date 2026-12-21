import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { and, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  auditLogs, businessMembers, businesses, customers, notifications, orderItems, orders, products, rateLimitBuckets,
  storefrontEnquiries, storefrontPages, storefrontRevisions, storefrontSettings, type StorefrontConfig,
} from "../drizzle/schema";
import { getDb } from "./db";
import { storagePutPublic } from "./storage";
import { ENV } from "./_core/env";
import { buildOrderLineSnapshots } from "./orderLineItems";
import { assertBusinessAccess } from "./platformRouter";
import { resolveTemplateSelection } from "./templateRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { hydrateStorefrontConfig } from "./storefrontDefaults";
import { sanitizeCustomCss } from "../shared/storefrontContent";
import { getBusinessPlan } from "./subscriptions";
import { storefrontConfigSchema as configSchema } from "./storefrontSchema";
import { ensureDraftPages, loadDraftPages, loadTemplateForBusiness } from "./storefrontPages";
import type { StorefrontPageRecord } from "../shared/storefrontContent";

type Database = NonNullable<Awaited<ReturnType<typeof getDb>>>;
type PageInput = Omit<StorefrontPageRecord, "id" | "businessId" | "createdAt" | "updatedAt" | "sortOrder" | "isHome">;

async function secureTemplateConfig(
  db: Database, businessId: number, config: StorefrontConfig,
) {
  if (config.theme?.customCss) {
    const plan = await getBusinessPlan(db, businessId);
    const allowed = ["pro", "business"].includes(plan.code);
    config = { ...config, theme: { ...config.theme, customCss: allowed ? sanitizeCustomCss(config.theme.customCss) : "" } };
  }
  if (!config.templateId) return config;
  const [settings] = await db.select({
    draftConfig: storefrontSettings.draftConfig, publishedConfig: storefrontSettings.publishedConfig,
  }).from(storefrontSettings).where(eq(storefrontSettings.businessId, businessId)).limit(1);
  const existing = settings?.draftConfig?.templateId === config.templateId
    || settings?.publishedConfig?.templateId === config.templateId;
  if (existing && config.templateSnapshot) {
    const snapshotId = (config.templateSnapshot as { id?: string } | null | undefined)?.id;
    if (snapshotId !== config.templateId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "The template snapshot does not match the selected template." });
    }
    return config;
  }
  const { builderConfig } = await resolveTemplateSelection(db, businessId, config.templateId, { allowUnavailable: existing });
  return {
    ...config,
    templateVersion: builderConfig.templateVersion,
    templateSnapshot: builderConfig.snapshot,
    pages: builderConfig.pages,
    sections: builderConfig.sections,
  };
}

async function replaceDraftPages(
  tx: Pick<Database, "delete" | "insert" | "select">, businessId: number, pages: PageInput[],
) {
  await tx.delete(storefrontPages).where(eq(storefrontPages.businessId, businessId));
  if (!pages.length) return;
  await tx.insert(storefrontPages).values(pages.map((page, index) => ({
    ...page,
    businessId,
    sortOrder: index,
    isHome: page.kind === "home",
  })));
}

function toPageInput(page: StorefrontPageRecord): PageInput {
  return {
    slug: page.slug, title: page.title, navLabel: page.navLabel, kind: page.kind,
    visible: page.visible, seoTitle: page.seoTitle, seoDescription: page.seoDescription, sections: page.sections,
  };
}

export function createStorefrontPreviewToken(businessId: number, ttlMs = 1000 * 60 * 60 * 24 * 7): { token: string; expiresAt: Date } {
  const expiresAt = Date.now() + ttlMs;
  return {
    token: `${businessId}.${expiresAt}.${previewTokenFor(businessId, expiresAt)}`,
    expiresAt: new Date(expiresAt),
  };
}

function previewTokenFor(businessId: number, expiresAt: number) {
  return createHmac("sha256", ENV.cookieSecret)
    .update(`storefront-preview:${businessId}:${expiresAt}`)
    .digest("base64url");
}

export function verifyStorefrontPreviewToken(token: string | undefined): number | null {
  if (!token) return null;
  const [businessRaw, expiresRaw, signature] = token.split(".");
  const businessId = Number(businessRaw);
  const expiresAt = Number(expiresRaw);
  if (!Number.isInteger(businessId) || !Number.isInteger(expiresAt) || !signature) return null;
  if (expiresAt < Date.now()) return null;
  const expected = previewTokenFor(businessId, expiresAt);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) return null;
  return businessId;
}

async function enforceCheckoutLimit(database: NonNullable<Awaited<ReturnType<typeof getDb>>>, identity: string) {
  const now = new Date();
  const key = createHash("sha256").update(`storefront-checkout:${identity}`).digest("hex");
  const [bucket] = await database.insert(rateLimitBuckets).values({
    key, count: 1, resetAt: new Date(now.getTime() + 60_000), updatedAt: now,
  }).onConflictDoUpdate({
    target: rateLimitBuckets.key,
    set: {
      count: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= now() THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
      resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= now() THEN now() + interval '1 minute' ELSE ${rateLimitBuckets.resetAt} END`,
      updatedAt: sql`now()`,
    },
  }).returning({ count: rateLimitBuckets.count });
  if (!bucket || bucket.count > 8) throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "Too many order requests. Please wait a minute and try again." });
}

export const storefrontRouter = router({
  settings: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "storefront");
    const loaded = await loadTemplateForBusiness(db, input.businessId);
    const pages = await ensureDraftPages(db, input.businessId);
    const [settings] = await db.select().from(storefrontSettings)
      .where(eq(storefrontSettings.businessId, input.businessId)).limit(1);
    return {
      config: hydrateStorefrontConfig(loaded.config, {
        businessName: loaded.businessName, industryName: loaded.industryName,
        industryGroup: loaded.industryGroup,
      }),
      pages,
      isPublished: settings?.isPublished ?? false,
      publishedAt: settings?.publishedAt ?? null,
      publishedPageCount: settings?.publishedPages?.length ?? 0,
    };
  }),

  uploadImage: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    fileName: z.string().trim().min(1).max(180),
    contentType: z.enum(["image/jpeg", "image/png", "image/webp", "image/avif"]),
    dataBase64: z.string().min(1).max(7_000_000),
  })).mutation(async ({ ctx, input }) => {
    await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const encoded = input.dataBase64.replace(/^data:[^;]+;base64,/, "");
    const data = Buffer.from(encoded, "base64");
    if (!data.length || data.length > 5 * 1024 * 1024) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Storefront images must be smaller than 5 MB." });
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
        `businesses/${input.businessId}/storefront/${randomUUID()}.${extension}`,
        data,
        input.contentType,
      );
      return { url: uploaded.url, key: uploaded.key };
    } catch (error) {
      throw new TRPCError({
        code: "SERVICE_UNAVAILABLE",
        message: error instanceof Error && error.message.includes("R2 is not configured")
          ? "Image storage is not configured yet. Add the Cloudflare R2 credentials before uploading storefront images."
          : "The image could not be uploaded. Check storage configuration and try again.",
      });
    }
  }),

  saveDraft: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    config: configSchema,
    pages: z.array(z.object({
      slug: z.string().trim().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      title: z.string().trim().min(1).max(120),
      navLabel: z.string().trim().min(1).max(40),
      kind: z.enum(["home","about","shop","services","booking","contact","faq","policy","work","listings","menu","gallery","custom"]),
      visible: z.boolean().default(true),
      seoTitle: z.string().trim().max(120).default(""),
      seoDescription: z.string().trim().max(320).default(""),
      sections: z.array(z.unknown()).max(40).default([]),
    })).max(20).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const config = await secureTemplateConfig(db, input.businessId, input.config as StorefrontConfig);
    const pages = await db.transaction(async tx => {
      await tx.insert(storefrontSettings).values({
        businessId: input.businessId, draftConfig: config, isPublished: false,
      }).onConflictDoUpdate({
        target: storefrontSettings.businessId,
        set: { draftConfig: config, updatedAt: new Date() },
      });
      if (input.pages) {
        await replaceDraftPages(tx as unknown as Database, input.businessId, input.pages as unknown as PageInput[]);
      }
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "storefront.draft_saved", entityType: "storefront",
        metadata: { pageCount: input.pages?.length ?? undefined },
      });
      return loadDraftPages(tx as unknown as Database, input.businessId);
    });
    return { success: true as const, pages };
  }),

  publish: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    config: configSchema,
    pages: z.array(z.object({
      slug: z.string().trim().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      title: z.string().trim().min(1).max(120),
      navLabel: z.string().trim().min(1).max(40),
      kind: z.enum(["home","about","shop","services","booking","contact","faq","policy","work","listings","menu","gallery","custom"]),
      visible: z.boolean().default(true),
      seoTitle: z.string().trim().max(120).default(""),
      seoDescription: z.string().trim().max(320).default(""),
      sections: z.array(z.unknown()).max(40).default([]),
    })).max(20).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const config = await secureTemplateConfig(db, input.businessId, input.config as StorefrontConfig);
    return db.transaction(async tx => {
      if (input.pages) await replaceDraftPages(tx as unknown as Database, input.businessId, input.pages as unknown as PageInput[]);
      const pages = await loadDraftPages(tx as unknown as Database, input.businessId);
      if (!pages.some(page => page.kind === "home")) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Add a home page before publishing the website." });
      }
      const [saved] = await tx.insert(storefrontSettings).values({
        businessId: input.businessId, draftConfig: config,
        publishedConfig: config, publishedPages: pages,
        isPublished: true, publishedAt: new Date(),
      }).onConflictDoUpdate({
        target: storefrontSettings.businessId,
        set: {
          draftConfig: config, publishedConfig: config, publishedPages: pages,
          isPublished: true, publishedAt: new Date(), updatedAt: new Date(),
        },
      }).returning({ businessId: storefrontSettings.businessId });
      const [latest] = await tx.select({ revision: storefrontRevisions.revision })
        .from(storefrontRevisions).where(eq(storefrontRevisions.businessId, input.businessId))
        .orderBy(desc(storefrontRevisions.revision)).limit(1);
      const revision = (latest?.revision ?? 0) + 1;
      await tx.insert(storefrontRevisions).values({
        businessId: input.businessId, revision, snapshot: config, pagesSnapshot: pages, createdByUserId: ctx.user.id,
      });
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "storefront.published", entityType: "storefront",
        metadata: { revision, pageCount: pages.length },
      });
      return { success: true as const, revision, businessId: saved.businessId, pages };
    });
  }),

  unpublish: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    await db.transaction(async tx => {
      await tx.update(storefrontSettings).set({ isPublished: false, updatedAt: new Date() })
        .where(eq(storefrontSettings.businessId, input.businessId));
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "storefront.unpublished", entityType: "storefront",
      });
    });
    return { success: true as const };
  }),

  revisions: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "storefront");
    const rows = await db.select({
      id: storefrontRevisions.id, revision: storefrontRevisions.revision,
      createdAt: storefrontRevisions.createdAt, pagesSnapshot: storefrontRevisions.pagesSnapshot,
      snapshot: storefrontRevisions.snapshot,
    }).from(storefrontRevisions).where(eq(storefrontRevisions.businessId, input.businessId))
      .orderBy(desc(storefrontRevisions.revision)).limit(30);
    return rows.map(row => ({
      id: row.id, revision: row.revision, createdAt: row.createdAt,
      pageCount: row.pagesSnapshot?.length ?? 0,
      templateId: row.snapshot?.templateId ?? null,
      publishedAt: row.createdAt,
    }));
  }),

  restoreRevision: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(), revisionId: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    return db.transaction(async tx => {
      const [revision] = await tx.select().from(storefrontRevisions).where(and(
        eq(storefrontRevisions.id, input.revisionId),
        eq(storefrontRevisions.businessId, input.businessId),
      )).limit(1);
      if (!revision) throw new TRPCError({ code: "NOT_FOUND", message: "Storefront revision not found." });
      const pages = (revision.pagesSnapshot ?? []).map(toPageInput);
      if (pages.length) await replaceDraftPages(tx as unknown as Database, input.businessId, pages);
      const [saved] = await tx.update(storefrontSettings).set({
        draftConfig: revision.snapshot, publishedConfig: revision.snapshot,
        publishedPages: revision.pagesSnapshot ?? [],
        isPublished: true, publishedAt: new Date(), updatedAt: new Date(),
      }).where(eq(storefrontSettings.businessId, input.businessId)).returning({ id: storefrontSettings.id });
      if (!saved) {
        await tx.insert(storefrontSettings).values({
          businessId: input.businessId, draftConfig: revision.snapshot,
          publishedConfig: revision.snapshot, publishedPages: revision.pagesSnapshot ?? [],
          isPublished: true, publishedAt: new Date(),
        });
      }
      await tx.insert(auditLogs).values({
        businessId: input.businessId, actorUserId: ctx.user.id,
        action: "storefront.revision_restored", entityType: "storefront",
        metadata: { restoredRevision: revision.revision },
      });
      return { success: true as const, restoredRevision: revision.revision };
    });
  }),

  previewLink: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "storefront");
    const [business] = await db.select({ slug: businesses.slug }).from(businesses)
      .where(eq(businesses.id, input.businessId)).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
    const { token, expiresAt } = createStorefrontPreviewToken(input.businessId);
    return { token, path: `/store/${business.slug}?preview=${encodeURIComponent(token)}`, expiresAt };
  }),

  get: publicProcedure.input(z.object({
    slug: z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/),
    page: z.string().trim().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
    preview: z.string().trim().max(400).optional(),
  })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Storefronts are temporarily unavailable." });
    const [business] = await db.select({
      id: businesses.id, name: businesses.name, slug: businesses.slug,
      industryId: businesses.industryId, businessType: businesses.businessType,
      description: businesses.description, phone: businesses.phone, contactEmail: businesses.contactEmail,
      address: businesses.address, city: businesses.city, state: businesses.state,
      currency: businesses.currency,
    }).from(businesses).where(and(eq(businesses.slug, input.slug), eq(businesses.status, "active"))).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront could not be found." });
    const [settings] = await db.select({
      isPublished: storefrontSettings.isPublished,
      publishedConfig: storefrontSettings.publishedConfig,
      publishedPages: storefrontSettings.publishedPages,
      draftConfig: storefrontSettings.draftConfig,
    }).from(storefrontSettings).where(eq(storefrontSettings.businessId, business.id)).limit(1);
    const previewBusinessId = verifyStorefrontPreviewToken(input.preview);
    const isPreview = previewBusinessId === business.id;
    const config = isPreview ? settings?.draftConfig : settings?.publishedConfig;
    if (!config || (!isPreview && !settings?.isPublished)) {
      throw new TRPCError({ code: "NOT_FOUND", message: "This business has not published its storefront yet." });
    }
    const pages = isPreview ? await loadDraftPages(db, business.id) : (settings?.publishedPages ?? []);
    const page = input.page ? pages.find(item => item.slug === input.page) : pages.find(item => item.isHome) ?? pages[0];
    const notFound = Boolean(input.page && !page);
    const catalogue = await db.select({
      id: products.id, name: products.name, sku: products.sku, category: products.category,
      description: products.description, price: products.price, stockQuantity: products.stockQuantity,
      weightGrams: products.weightGrams, options: products.options, images: products.images,
    }).from(products).where(and(
      eq(products.businessId, business.id), eq(products.status, "active"),
    )).orderBy(products.createdAt).limit(100);
    const salesRows = catalogue.length ? await db.select({
      productId: orderItems.productId,
      sold: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
    }).from(orderItems).innerJoin(orders, eq(orderItems.orderId, orders.id)).where(and(
      eq(orders.businessId, business.id), eq(orders.paymentStatus, "paid"), ne(orders.status, "cancelled"),
    )).groupBy(orderItems.productId) : [];
    const salesByProduct = new Map(salesRows.filter(row => row.productId !== null).map(row => [row.productId!, Number(row.sold)]));
    return {
      business,
      settings: config,
      pages,
      page: page ?? null,
      notFound,
      isPreview,
      products: catalogue.map(product => ({ ...product, salesCount: salesByProduct.get(product.id) ?? 0 })),
    };
  }),

  submitEnquiry: publicProcedure.input(z.object({
    slug: z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/),
    pageSlug: z.string().trim().min(1).max(60).default("home"),
    type: z.enum(["contact", "booking", "quote", "enquiry", "newsletter"]).default("contact"),
    name: z.string().trim().min(2).max(160),
    email: z.string().trim().email().max(320).optional().or(z.literal("")),
    phone: z.string().trim().min(7).max(32).optional().or(z.literal("")),
    message: z.string().trim().min(2).max(3000),
  })).mutation(async ({ ctx, input }) => {
    const ip = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Enquiries are temporarily unavailable." });
    await enforceCheckoutLimit(db, `enquiry:${ip}`);
    const [business] = await db.select({ id: businesses.id, name: businesses.name })
      .from(businesses).where(and(eq(businesses.slug, input.slug), eq(businesses.status, "active"))).limit(1);
    if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront could not be found." });
    const [settings] = await db.select({ isPublished: storefrontSettings.isPublished })
      .from(storefrontSettings).where(eq(storefrontSettings.businessId, business.id)).limit(1);
    if (!settings?.isPublished) throw new TRPCError({ code: "NOT_FOUND", message: "This storefront is not accepting enquiries." });
    await db.insert(storefrontEnquiries).values({
      businessId: business.id, pageSlug: input.pageSlug, type: input.type,
      name: input.name, email: input.email || null, phone: input.phone || null, message: input.message,
    });
    const [owner] = await db.select({ userId: businesses.ownerUserId }).from(businesses).where(eq(businesses.id, business.id)).limit(1);
    const members = await db.select({ userId: businessMembers.userId }).from(businessMembers)
      .where(and(eq(businessMembers.businessId, business.id), eq(businessMembers.status, "active")));
    const recipients = [...new Set([owner?.userId, ...members.map(member => member.userId)].filter((id): id is number => typeof id === "number"))];
    if (recipients.length) await db.insert(notifications).values(recipients.map(userId => ({
      businessId: business.id, userId, title: "New website enquiry",
      body: `${input.name} sent a ${input.type} enquiry from ${input.pageSlug}.`, href: "/merchant",
    }))).catch(error => console.error("[Notifications] Could not create enquiry notification:", error));
    return { success: true as const, message: "Your message has been sent to the business." };
  }),

  enquiries: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "customers");
    return db.select().from(storefrontEnquiries)
      .where(eq(storefrontEnquiries.businessId, input.businessId))
      .orderBy(desc(storefrontEnquiries.createdAt)).limit(100);
  }),

  createOrder: publicProcedure.input(z.object({
    slug: z.string().trim().min(1).max(96).regex(/^[a-z0-9-]+$/),
    customerName: z.string().trim().min(2).max(160),
    customerEmail: z.string().trim().email().max(320).optional().or(z.literal("")),
    customerPhone: z.string().trim().min(7).max(32),
    fulfillmentMethod: z.enum(["delivery", "pickup"]).default("delivery"),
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
    })).min(1).max(30),
  }).superRefine((value, ctx) => {
    if (value.fulfillmentMethod === "delivery" && !value.shippingAddress) {
      ctx.addIssue({ code: "custom", message: "Enter a delivery address or choose pickup.", path: ["shippingAddress"] });
    }
    if (new Set(value.items.map(item => item.productId)).size !== value.items.length) {
      ctx.addIssue({ code: "custom", message: "Each product can only appear once. Update its quantity instead.", path: ["items"] });
    }
  })).mutation(async ({ ctx, input }) => {
    const ip = ctx.req.ip || ctx.req.socket.remoteAddress || "unknown";
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Orders are temporarily unavailable." });
    await enforceCheckoutLimit(db, ip);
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

      const [order] = await tx.insert(orders).values({
        businessId: business.id, customerId, orderNumber,
        subtotal: snapshot.subtotal, deliveryFee: "0.00", total: snapshot.subtotal,
        fulfillmentMethod: input.fulfillmentMethod,
        shippingAddress: input.fulfillmentMethod === "delivery" && input.shippingAddress ? {
          ...input.shippingAddress, phone: input.shippingAddress.phone.trim(),
          email: input.shippingAddress.email?.trim().toLowerCase() || null,
        } : null,
        deliveryInstructions: input.deliveryInstructions?.trim() || null,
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

    const [businessOwner] = await db.select({ userId: businesses.ownerUserId }).from(businesses).where(eq(businesses.id, business.id)).limit(1);
    const teamMembers = await db.select({ userId: businessMembers.userId }).from(businessMembers).where(and(eq(businessMembers.businessId, business.id), eq(businessMembers.status, "active")));
    const recipients = [...new Set([businessOwner?.userId, ...teamMembers.map(member => member.userId)].filter((id): id is number => typeof id === "number"))];
    if (recipients.length) await db.insert(notifications).values(recipients.map(userId => ({
      businessId: business.id, userId, title: "New storefront order", body: `${created.orderNumber} was submitted by a customer.`, href: "/merchant",
    }))).catch(error => console.error("[Notifications] Could not create storefront order notification:", error));

    return {
      success: true as const, orderNumber: created.orderNumber, total: created.total,
      businessName: business.name, paymentStatus: "unpaid" as const,
      message: input.fulfillmentMethod === "delivery" ? "Your order request has been sent to the business. The business will confirm delivery options and payment." : "Your pickup order request has been sent to the business. No payment was collected online.",
    };
  }),
});
