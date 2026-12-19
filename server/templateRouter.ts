import { and, asc, count, desc, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  businesses, industryDirectory, siteTemplates, siteTemplateVersions, siteTemplateFavorites,
  storefrontSettings, type SiteTemplateDesignConfig, type StorefrontConfig,
} from "../drizzle/schema";
import { getDb } from "./db";
import { adminProcedure, protectedProcedure, publicProcedure, router as createRouter } from "./_core/trpc";
import { assertBusinessAccess } from "./platformRouter";
import { getBusinessPlan } from "./subscriptions";

const planRank: Record<string, number> = { FREE: 0, STARTER: 1, GROWTH: 2, PRO: 3, BUSINESS: 4 };
export function templatePlanAllows(currentPlan: string, minimumPlan: string) {
  return (planRank[currentPlan] ?? -1) >= (planRank[minimumPlan] ?? Number.MAX_SAFE_INTEGER);
}
export function templateIndustryMatches(templateIndustry: string, businessIndustry: string) {
  return templateIndustry === businessIndustry;
}
export function templateIdMatchesFilter(templateId: string, filter: string[] | undefined) {
  return !filter || filter.includes(templateId);
}
export function templateAccessIsConsistent(access: "Free" | "Premium", minimumPlan: string) {
  return access === "Free" ? minimumPlan === "FREE" : (planRank[minimumPlan] ?? -1) >= planRank.GROWTH;
}
export function publishedVersionAfterAction(currentPublishedVersion: number | null, currentVersion: number, action: "publish" | "archive" | "restore") {
  return action === "publish" ? currentVersion : currentPublishedVersion;
}
export function nextTemplateVersion(currentVersion: number) {
  return currentVersion + 1;
}
export function industrySlugForVersion(snapshot: Record<string, unknown>, currentIndustrySlug: string) {
  return typeof snapshot.industrySlug === "string" ? snapshot.industrySlug : currentIndustrySlug;
}
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 120);
const paletteSchema = z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).length(4);
const designConfigSchema = z.object({
  composition: z.enum(["editorial","catalogue","bento","minimal","lookbook","booking","portfolio","local","trade","listing"]),
  hero: z.enum(["image","split","banner","center","editorial"]),
  font: z.enum(["serif","sans","display"]),
  density: z.enum(["airy","balanced","dense"]),
  palette: paletteSchema,
  sections: z.array(z.string().trim().min(2).max(80)).min(3).max(16),
  navigation: z.string().trim().min(2).max(100),
  cardStyle: z.string().trim().min(2).max(100),
  industryName: z.string().trim().min(2).max(120),
  industryGroup: z.string().trim().min(2).max(48),
  modules: z.array(z.string().trim().min(2).max(80)).max(30),
});
const templateFields = {
  name: z.string().trim().min(2).max(180),
  description: z.string().trim().min(20).max(3000),
  style: z.string().trim().min(2).max(80),
  layout: z.string().trim().min(2).max(120),
  designKey: z.string().trim().min(2).max(80),
  designConfig: designConfigSchema,
  supportedFeatures: z.array(z.string().trim().min(2).max(80)).max(40),
  access: z.enum(["Free","Premium"]),
  minPlan: z.enum(["FREE","STARTER","GROWTH","PRO","BUSINESS"]),
  featured: z.boolean(),
  previewImage: z.string().trim().max(2048).refine(value => value.startsWith("/") || value.startsWith("https://") || value.startsWith("http://"), "Use a valid image URL or local asset path.").nullable(),
  sortOrder: z.number().int().min(0).max(10000),
};
export const snapshotOf = (template: typeof siteTemplates.$inferSelect) => ({
  industrySlug: template.industrySlug,
  name: template.name, description: template.description, style: template.style, layout: template.layout,
  designKey: template.designKey, designConfig: template.designConfig, supportedFeatures: template.supportedFeatures,
  access: template.access, minPlan: template.minPlan, featured: template.featured,
  previewImage: template.previewImage, sortOrder: template.sortOrder,
});
const styleFilterAliases: Record<string,string[]> = {
  "Minimalist":["Minimal boutique","Service menu editorial"],
  "Luxury":["Editorial luxury"],
  "Editorial":["Image-led lookbook","Project storytelling"],
  "Modern":["Listings and discovery","Fast reorder commerce","Search-led listings"],
  "Corporate":["B2B wholesale","Trade catalogue"],
  "Creative":["Creative portfolio"],
  "Bold":["Bold contemporary"],
  "Colourful":["Campaign-led retail"],
  "Dark":["Bold contemporary"],
  "Clean":["Search-led commerce","Navigation-led commerce"],
  "Traditional":["Community-first local"],
  "African-inspired":["Neighbourhood discovery"],
  "Professional":["Booking-first service","People-led professional"],
  "Playful":["Availability-led booking"],
};
const layoutFilterAliases: Record<string,string[]> = {
  "Catalogue-first":["Search and category storefront","Split category index and product shelf"],
  "Image-led":["Asymmetric campaign grid","Full-width launch campaign and product rail"],
  "Editorial":["Full-bleed editorial story","Horizontal editorial rail","Editorial case study and outcome cards"],
  "Grid-based":["Whitespace-led collection grid"],
  "Single-page":["Trust-led local landing page","Local guide with trust and location panels"],
  "Multi-page":["Filterable listing cards","Search filters with featured property cards"],
  "Booking-focused":["Service menu and booking funnel","Availability board and booking cards"],
  "Service-focused":["Priced service menu and appointment path"],
  "Product-focused":["Bulk catalogue and quote workspace","Compact order list with quantity controls","Specification table and quote workspace"],
  "Content-focused":["Masonry project gallery","Team profiles and expertise grid","Editorial case study and outcome cards"],
};

const defaultStorefrontConfig = (name: string): StorefrontConfig => ({
  templateId: null, fontFamily: "sans", heroLayout: "split", showAnnouncement: true, showProducts: true,
  showAbout: true, showContact: true, ctaLabel: "Explore products",
  footerNote: "Orders are managed directly by this business.",
  description: `Discover products and services from ${name}.`, heroTitle: name,
  heroSubtitle: "Explore the business and get in touch.",
  announcement: "Welcome", primaryColor: "#F05D45", accentColor: "#1E3A32",
  heroImageUrl: null, logoUrl: null, aboutTitle: `About ${name}`,
  aboutBody: `Thank you for supporting ${name}.`,
});

async function database() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Template marketplace is temporarily unavailable." });
  return db;
}

export const templateRouter = createRouter({
  list: publicProcedure.input(z.object({
    industryId: z.string().trim().max(80).optional(),
    businessType: z.string().trim().max(100).optional(),
    group: z.string().trim().max(48).optional(),
    style: z.string().trim().max(80).optional(),
    layout: z.string().trim().max(120).optional(),
    feature: z.string().trim().max(80).optional(),
    access: z.enum(["Free","Premium"]).optional(),
    search: z.string().trim().max(160).optional(),
    featuredOnly: z.boolean().default(false),
    templateIds: z.array(z.string().trim().min(2).max(160)).max(1500).optional(),
    sort: z.enum(["featured","newest","name","popular","relevance"]).default("featured"),
    limit: z.number().int().min(1).max(1500).default(48),
    offset: z.number().int().min(0).max(10000).default(0),
  }).default({ featuredOnly: false, sort: "featured", limit: 48, offset: 0 })).query(async ({ input }) => {
    const db = await database();
    const rows = await db.select({
      template: siteTemplates,
      industryName: industryDirectory.name,
      industryGroup: industryDirectory.groupName,
      industrySubcategories: industryDirectory.subcategories,
    }).from(siteTemplates).innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(and(eq(siteTemplates.status, "published"), eq(industryDirectory.active, true)))
      .orderBy(desc(siteTemplates.featured), asc(siteTemplates.sortOrder), asc(siteTemplates.name));
    const term = input.search?.toLowerCase() ?? "";
    const filtered = rows.filter(row => {
      const template = row.template;
      const haystack = [template.name, template.description, row.industryName, row.industrySubcategories.join(" "), template.style, template.layout, ...template.supportedFeatures].join(" ").toLowerCase();
      return (!input.industryId || template.industrySlug === input.industryId)
        && (!input.businessType || row.industrySubcategories.includes(input.businessType))
        && (!input.group || row.industryGroup === input.group)
        && (!input.style || [input.style, ...(styleFilterAliases[input.style] || [])].includes(template.style))
        && (!input.layout || [input.layout, ...(layoutFilterAliases[input.layout] || [])].includes(template.layout))
        && (!input.feature || template.supportedFeatures.includes(input.feature))
        && (!input.access || template.access === input.access)
        && (!input.featuredOnly || template.featured)
        && templateIdMatchesFilter(template.id, input.templateIds)
        && (!term || haystack.includes(term));
    });
    if (input.sort === "newest") filtered.sort((a,b) => b.template.updatedAt.getTime() - a.template.updatedAt.getTime());
    if (input.sort === "name") filtered.sort((a,b) => a.template.name.localeCompare(b.template.name));
    if (input.sort === "popular") {
      const counts = await db.select({ templateId: siteTemplateFavorites.templateId, total: count() })
        .from(siteTemplateFavorites).groupBy(siteTemplateFavorites.templateId);
      const popularity = new Map(counts.map(row => [row.templateId, Number(row.total)]));
      filtered.sort((a,b) => (popularity.get(b.template.id) || 0) - (popularity.get(a.template.id) || 0)
        || Number(b.template.featured) - Number(a.template.featured)
        || a.template.sortOrder - b.template.sortOrder);
    }
    if (input.sort === "relevance") {
      filtered.sort((a,b) => {
        const score = (name:string, description:string) => !term ? 0
          : name.toLowerCase() === term ? 4
          : name.toLowerCase().startsWith(term) ? 3
          : name.toLowerCase().includes(term) ? 2
          : description.toLowerCase().includes(term) ? 1 : 0;
        return score(b.template.name,b.template.description) - score(a.template.name,a.template.description)
          || Number(b.template.featured) - Number(a.template.featured)
          || a.template.sortOrder - b.template.sortOrder;
      });
    }
    return {
      items: filtered.slice(input.offset, input.offset + input.limit).map(row => ({
        ...row.template, industryName: row.industryName, industryGroup: row.industryGroup,
        industrySubcategories: row.industrySubcategories,
      })),
      total: filtered.length,
      offset: input.offset,
      limit: input.limit,
    };
  }),

  getPublished: publicProcedure.input(z.object({ id: z.string().trim().min(2).max(160) })).query(async ({ input }) => {
    const db = await database();
    const [template] = await db.select().from(siteTemplates).where(eq(siteTemplates.id, input.id)).limit(1);
    if (!template?.publishedVersion) throw new TRPCError({ code: "NOT_FOUND", message: "This template has no published version." });
    const [version] = await db.select().from(siteTemplateVersions).where(and(
      eq(siteTemplateVersions.templateId, input.id), eq(siteTemplateVersions.version, template.publishedVersion),
    )).limit(1);
    if (!version) throw new TRPCError({ code: "NOT_FOUND", message: "The published template version could not be found." });
    const snapshot = version.snapshot as Record<string, unknown>;
    const publishedIndustrySlug = industrySlugForVersion(snapshot, template.industrySlug);
    const [industry] = await db.select().from(industryDirectory).where(eq(industryDirectory.slug, publishedIndustrySlug)).limit(1);
    if (!industry) throw new TRPCError({ code: "NOT_FOUND", message: "The published template industry is no longer available." });
    return {
      ...snapshot,
      id: template.id, industrySlug: publishedIndustrySlug, industryName: industry.name,
      industryGroup: industry.groupName, industrySubcategories: industry.subcategories,
      status: "published", version: template.publishedVersion,
    };
  }),

  get: publicProcedure.input(z.object({ id: z.string().trim().min(2).max(160) })).query(async ({ input }) => {
    const db = await database();
    const [row] = await db.select({
      template: siteTemplates, industryName: industryDirectory.name,
      industryGroup: industryDirectory.groupName, industrySubcategories: industryDirectory.subcategories,
    }).from(siteTemplates).innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(and(eq(siteTemplates.id, input.id), eq(siteTemplates.status, "published"), eq(industryDirectory.active, true))).limit(1);
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "This template is no longer available." });
    return { ...row.template, industryName: row.industryName, industryGroup: row.industryGroup, industrySubcategories: row.industrySubcategories };
  }),

  favourites: protectedProcedure.query(async ({ ctx }) => {
    const db = await database();
    const rows = await db.select({ templateId: siteTemplateFavorites.templateId }).from(siteTemplateFavorites)
      .where(eq(siteTemplateFavorites.userId, ctx.user.id));
    return rows.map(row => row.templateId);
  }),

  toggleFavourite: protectedProcedure.input(z.object({ templateId: z.string().trim().min(2).max(160) })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const [template] = await db.select({ id: siteTemplates.id }).from(siteTemplates)
      .where(and(eq(siteTemplates.id, input.templateId), eq(siteTemplates.status, "published"))).limit(1);
    if (!template) throw new TRPCError({ code: "NOT_FOUND", message: "Template not found." });
    const [existing] = await db.select({ id: siteTemplateFavorites.id }).from(siteTemplateFavorites)
      .where(and(eq(siteTemplateFavorites.userId, ctx.user.id), eq(siteTemplateFavorites.templateId, input.templateId))).limit(1);
    if (existing) {
      await db.delete(siteTemplateFavorites).where(eq(siteTemplateFavorites.id, existing.id));
      return { favourite: false as const };
    }
    await db.insert(siteTemplateFavorites).values({ userId: ctx.user.id, templateId: input.templateId }).onConflictDoNothing();
    return { favourite: true as const };
  }),

  select: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    templateId: z.string().trim().min(2).max(160),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const [template] = await db.select().from(siteTemplates).where(and(
      eq(siteTemplates.id, input.templateId), eq(siteTemplates.status, "published"),
    )).limit(1);
    if (!template) throw new TRPCError({ code: "NOT_FOUND", message: "This template is not published." });
    const plan = await getBusinessPlan(db, input.businessId);
    if (!templatePlanAllows(plan.code, template.minPlan)) {
      throw new TRPCError({ code: "FORBIDDEN", message: `This template requires the ${template.minPlan} plan or above.` });
    }
    const [business] = await db.select({ name: businesses.name, industryId: businesses.industryId }).from(businesses)
      .where(eq(businesses.id, input.businessId)).limit(1);
    if (!business || !templateIndustryMatches(template.industrySlug, business.industryId)) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a template that matches this business category. Change the business category before switching industries." });
    }
    const [settings] = await db.select().from(storefrontSettings)
      .where(eq(storefrontSettings.businessId, input.businessId)).limit(1);
    const current = settings?.draftConfig ?? defaultStorefrontConfig(business?.name ?? "Your business");
    const next = { ...current, templateId: template.id };
    await db.insert(storefrontSettings).values({
      businessId: input.businessId, draftConfig: next, isPublished: false,
    }).onConflictDoUpdate({
      target: storefrontSettings.businessId,
      set: { draftConfig: next, updatedAt: new Date() },
    });
    return { success: true as const, templateId: template.id };
  }),

  adminList: adminProcedure.input(z.object({
    query: z.string().trim().max(160).optional(),
    status: z.enum(["all","draft","published","archived"]).default("all"),
    industryId: z.string().trim().max(80).optional(),
    limit: z.number().int().min(1).max(1500).default(100),
    offset: z.number().int().min(0).max(10000).default(0),
  }).default({ status: "all", limit: 100, offset: 0 })).query(async ({ input }) => {
    const db = await database();
    const rows = await db.select({ template: siteTemplates, industryName: industryDirectory.name, industryGroup: industryDirectory.groupName, industrySubcategories: industryDirectory.subcategories })
      .from(siteTemplates).innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .orderBy(desc(siteTemplates.updatedAt), asc(siteTemplates.industrySlug), asc(siteTemplates.sortOrder), asc(siteTemplates.name));
    const term = input.query?.toLowerCase() ?? "";
    const filtered = rows.filter(row =>
      (input.status === "all" || row.template.status === input.status)
      && (!input.industryId || row.template.industrySlug === input.industryId)
      && (!term || `${row.template.name} ${row.industryName} ${row.template.style}`.toLowerCase().includes(term))
    );
    return { items: filtered.slice(input.offset, input.offset + input.limit).map(row => ({ ...row.template, industryName: row.industryName, industryGroup: row.industryGroup, industrySubcategories: row.industrySubcategories })), total: filtered.length };
  }),

  create: adminProcedure.input(z.object({
    id: z.string().trim().min(2).max(160).optional(),
    industrySlug: z.string().trim().min(2).max(80),
    ...templateFields,
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const { id: requestedId, industrySlug, ...fields } = input;
    const [industry] = await db.select().from(industryDirectory).where(and(eq(industryDirectory.slug, industrySlug), eq(industryDirectory.active, true))).limit(1);
    if (!industry) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose an active industry." });
    if (!templateAccessIsConsistent(fields.access, fields.minPlan)) throw new TRPCError({ code: "BAD_REQUEST", message: "Free templates must use the FREE plan. Premium templates must require GROWTH or above." });
    const id = slugify(requestedId || `${industrySlug}-${fields.name}`);
    const [created] = await db.insert(siteTemplates).values({
      id, industrySlug, ...fields, designConfig: fields.designConfig as SiteTemplateDesignConfig,
      status: "draft", version: 1,
    }).returning();
    await db.insert(siteTemplateVersions).values({ templateId: id, version: 1, snapshot: snapshotOf(created), createdByUserId: ctx.user.id });
    return created;
  }),

  update: adminProcedure.input(z.object({
    id: z.string().trim().min(2).max(160),
    industrySlug: z.string().trim().min(2).max(80).optional(),
    name: templateFields.name.optional(),
    description: templateFields.description.optional(),
    style: templateFields.style.optional(),
    layout: templateFields.layout.optional(),
    designKey: templateFields.designKey.optional(),
    designConfig: designConfigSchema.optional(),
    supportedFeatures: templateFields.supportedFeatures.optional(),
    access: templateFields.access.optional(),
    minPlan: templateFields.minPlan.optional(),
    featured: templateFields.featured.optional(),
    previewImage: templateFields.previewImage.optional(),
    sortOrder: templateFields.sortOrder.optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const { id, ...changes } = input;
    if (changes.industrySlug) {
      const [industry] = await db.select({ slug: industryDirectory.slug }).from(industryDirectory)
        .where(and(eq(industryDirectory.slug, changes.industrySlug), eq(industryDirectory.active, true))).limit(1);
      if (!industry) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose an active industry." });
    }
    const [current] = await db.select().from(siteTemplates).where(eq(siteTemplates.id, id)).limit(1);
    if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Template not found." });
    const nextAccess = changes.access || current.access;
    const nextMinimumPlan = changes.minPlan || current.minPlan;
    if (!templateAccessIsConsistent(nextAccess as "Free" | "Premium", nextMinimumPlan)) throw new TRPCError({ code: "BAD_REQUEST", message: "Free templates must use the FREE plan. Premium templates must require GROWTH or above." });
    const nextVersion = current.version + 1;
    const [updated] = await db.update(siteTemplates).set({
      ...changes, ...(changes.designConfig ? { designConfig: changes.designConfig as SiteTemplateDesignConfig } : {}),
      version: nextVersion, status: current.status === "published" ? "draft" : current.status, publishedAt: null, updatedAt: new Date(),
    }).where(eq(siteTemplates.id, id)).returning();
    await db.insert(siteTemplateVersions).values({
      templateId: id, version: nextVersion, snapshot: snapshotOf(updated), createdByUserId: ctx.user.id,
    });
    return updated;
  }),

  duplicate: adminProcedure.input(z.object({
    id: z.string().trim().min(2).max(160),
    name: z.string().trim().min(2).max(180).optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const [source] = await db.select().from(siteTemplates).where(eq(siteTemplates.id, input.id)).limit(1);
    if (!source) throw new TRPCError({ code: "NOT_FOUND", message: "Template not found." });
    const id = `${slugify(input.name || source.name)}-${randomUUID().slice(0,8)}`;
    const [copy] = await db.insert(siteTemplates).values({
      ...snapshotOf(source), id, industrySlug: source.industrySlug,
      name: input.name || `${source.name} Copy`, status: "draft", version: 1,
      featured: false, publishedAt: null, createdAt: new Date(), updatedAt: new Date(),
    }).returning();
    await db.insert(siteTemplateVersions).values({ templateId: id, version: 1, snapshot: snapshotOf(copy), createdByUserId: ctx.user.id });
    return copy;
  }),

  setStatus: adminProcedure.input(z.object({
    id: z.string().trim().min(2).max(160),
    action: z.enum(["publish","archive","restore"]),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const [current] = await db.select().from(siteTemplates).where(eq(siteTemplates.id, input.id)).limit(1);
    if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Template not found." });
    const status = input.action === "archive" ? "archived" : input.action === "restore" ? "draft" : "published";
    const [updated] = await db.update(siteTemplates).set({
      status, publishedAt: status === "published" ? new Date() : null,
      publishedVersion: publishedVersionAfterAction(current.publishedVersion, current.version, input.action),
      updatedAt: new Date(),
    }).where(eq(siteTemplates.id, input.id)).returning();
    if (input.action === "publish") {
      await db.insert(siteTemplateVersions).values({
        templateId: input.id, version: updated.version, snapshot: snapshotOf(updated), createdByUserId: ctx.user.id,
      }).onConflictDoNothing();
    }
    return updated;
  }),

  versions: adminProcedure.input(z.object({ id: z.string().trim().min(2).max(160) })).query(async ({ input }) => {
    const db = await database();
    return db.select().from(siteTemplateVersions).where(eq(siteTemplateVersions.templateId, input.id))
      .orderBy(desc(siteTemplateVersions.version));
  }),

  restoreVersion: adminProcedure.input(z.object({
    id: z.string().trim().min(2).max(160), version: z.number().int().positive(),
  })).mutation(async ({ ctx, input }) => {
    const db = await database();
    const [version] = await db.select().from(siteTemplateVersions).where(and(
      eq(siteTemplateVersions.templateId, input.id), eq(siteTemplateVersions.version, input.version),
    )).limit(1);
    if (!version) throw new TRPCError({ code: "NOT_FOUND", message: "Template version not found." });
    const [current] = await db.select().from(siteTemplates).where(eq(siteTemplates.id, input.id)).limit(1);
    if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Template not found." });
    const snapshot = version.snapshot as Record<string, unknown>;
    const [updated] = await db.update(siteTemplates).set({
      ...(snapshot as Partial<typeof siteTemplates.$inferInsert>),
      version: nextTemplateVersion(current.version), status: "draft", publishedAt: null, updatedAt: new Date(),
    }).where(eq(siteTemplates.id, input.id)).returning();
    await db.insert(siteTemplateVersions).values({
      templateId: input.id, version: updated.version, snapshot: snapshotOf(updated), createdByUserId: ctx.user.id,
    });
    return updated;
  }),
});
