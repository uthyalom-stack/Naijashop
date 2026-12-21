import { and, asc, count, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  auditLogs, businesses, industryDirectory, siteTemplates, siteTemplateVersions, siteTemplateFavorites,
  storefrontSettings, type SiteTemplateDesignConfig, type StorefrontConfig,
} from "../drizzle/schema";
import { getDb } from "./db";
import { adminProcedure, protectedProcedure, publicProcedure, router as createRouter } from "./_core/trpc";
import { assertBusinessAccess } from "./platformRouter";
import { getBusinessPlan, planAllows, templateAccessIsConsistent } from "./subscriptions";
import { snapshotOf as snapshotTemplateRow } from "./templateSeeds";
import { resetDraftPagesForTemplate } from "./storefrontPages";
import {
  normalizeTemplatePages, previewConfigForTemplate, sampleContentForTemplate, supportedPagesForComposition,
  type SiteTemplatePreviewConfig, type SiteTemplateSampleContent, type TemplateSnapshot,
} from "../shared/templateMetadata";

export const templatePlanAllows = planAllows;
export { templateAccessIsConsistent };
export function templateSelectable(status: string, industryActive: boolean) {
  return status === "published" && industryActive;
}
export function templateIndustryMatches(templateIndustry: string, businessIndustry: string) {
  return templateIndustry === businessIndustry;
}
export function templateIdMatchesFilter(templateId: string, filter: string[] | undefined) {
  return !filter || filter.includes(templateId);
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
const supportedPagesSchema = z.array(z.string().trim().min(1).max(60)).min(1).max(20);
const sampleContentSchema = z.object({
  heroTitle: z.string().trim().max(180),
  heroSubtitle: z.string().trim().max(600),
  ctaLabel: z.string().trim().max(60),
  categories: z.array(z.string().trim().min(1).max(80)).max(20),
  products: z.array(z.string().trim().min(1).max(120)).max(20),
  sections: z.array(z.object({
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().max(600),
  })).max(20),
});
const previewConfigSchema = z.object({
  viewports: z.array(z.enum(["desktop", "tablet", "mobile"])).min(1).max(3),
  demoMode: z.literal(true),
  mobile: z.object({ width: z.literal(390), height: z.literal(844) }),
  tablet: z.object({ width: z.literal(768), height: z.literal(1024) }),
});
const templateFields = {
  name: z.string().trim().min(2).max(180),
  description: z.string().trim().min(20).max(3000),
  style: z.string().trim().min(2).max(80),
  layout: z.string().trim().min(2).max(120),
  designKey: z.string().trim().min(2).max(80),
  designConfig: designConfigSchema,
  supportedPages: supportedPagesSchema,
  supportedFeatures: z.array(z.string().trim().min(2).max(80)).max(40),
  sampleContent: sampleContentSchema,
  previewConfig: previewConfigSchema,
  access: z.enum(["Free","Premium"]),
  minPlan: z.enum(["FREE","STARTER","GROWTH","PRO","BUSINESS"]),
  featured: z.boolean(),
  previewImage: z.string().trim().max(2048).refine(value => value.startsWith("/") || value.startsWith("https://") || value.startsWith("http://"), "Use a valid image URL or local asset path.").nullable(),
  sortOrder: z.number().int().min(0).max(10000),
};

export const snapshotOf = (template: typeof siteTemplates.$inferSelect) => snapshotTemplateRow(template);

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
  templateId: null,
  templateVersion: null,
  templateSnapshot: null,
  pages: [],
  sections: [],
  fontFamily: "sans", heroLayout: "split", showAnnouncement: true, showProducts: true,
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

type Database = Awaited<ReturnType<typeof database>>;

function sampleContentWithFallback(
  sampleContent: SiteTemplateSampleContent | undefined,
  template: { name: string; industryName: string; designConfig: SiteTemplateDesignConfig },
): SiteTemplateSampleContent {
  if (sampleContent?.heroTitle) return sampleContent;
  return sampleContentForTemplate({
    name: template.name, industryName: template.industryName,
    composition: template.designConfig.composition, sections: template.designConfig.sections,
    categories: template.designConfig.modules,
  });
}

function previewConfigWithFallback(previewConfig: SiteTemplatePreviewConfig | undefined) {
  return previewConfig?.viewports?.length ? previewConfig : previewConfigForTemplate();
}

export function builderConfigFor(template: {
  id: string; version: number; name: string; description: string; style: string; layout: string;
  designKey: string; designConfig: SiteTemplateDesignConfig; supportedPages: string[];
  supportedFeatures: string[]; sampleContent: SiteTemplateSampleContent; previewConfig: SiteTemplatePreviewConfig;
  access: string; minPlan: string; featured: boolean; previewImage: string | null; sortOrder: number;
}, industry: { slug: string; name: string; groupName: string; subcategories: string[] }) {
  const pages = normalizeTemplatePages(template.supportedPages, template.designConfig.composition);
  const sampleContent = sampleContentWithFallback(template.sampleContent, {
    name: template.name, industryName: industry.name, designConfig: template.designConfig,
  });
  const previewConfig = previewConfigWithFallback(template.previewConfig);
  const snapshot: TemplateSnapshot = {
    id: template.id,
    version: template.version,
    industrySlug: industry.slug,
    industryName: industry.name,
    industryGroup: industry.groupName,
    industrySubcategories: industry.subcategories,
    name: template.name,
    description: template.description,
    style: template.style,
    layout: template.layout,
    designKey: template.designKey,
    designConfig: template.designConfig,
    supportedPages: pages,
    supportedFeatures: [...new Set(template.supportedFeatures)],
    sampleContent,
    previewConfig,
    access: template.access as "Free" | "Premium",
    minPlan: template.minPlan,
    featured: template.featured,
    previewImage: template.previewImage,
    sortOrder: template.sortOrder,
    status: "published",
  };
  return {
    templateId: template.id,
    templateVersion: template.version,
    industrySlug: industry.slug,
    industryName: industry.name,
    subcategory: industry.subcategories[0] ?? null,
    layout: template.layout,
    designConfig: template.designConfig,
    pages,
    sections: template.designConfig.sections,
    styling: {
      font: template.designConfig.font,
      density: template.designConfig.density,
      palette: template.designConfig.palette,
      navigation: template.designConfig.navigation,
      cardStyle: template.designConfig.cardStyle,
    },
    supportedModules: template.designConfig.modules,
    supportedFeatures: template.supportedFeatures,
    sampleContent,
    previewConfig,
    snapshot,
  };
}

async function publishedTemplate(db: Database, id: string) {
  const [template] = await db.select().from(siteTemplates).where(eq(siteTemplates.id, id)).limit(1);
  if (!template?.publishedVersion) throw new TRPCError({ code: "NOT_FOUND", message: "This template has no published version." });
  const [version] = await db.select().from(siteTemplateVersions).where(and(
    eq(siteTemplateVersions.templateId, id), eq(siteTemplateVersions.version, template.publishedVersion),
  )).limit(1);
  if (!version) throw new TRPCError({ code: "NOT_FOUND", message: "The published template version could not be found." });
  const snapshot = version.snapshot as Record<string, unknown>;
  const industrySlug = industrySlugForVersion(snapshot, template.industrySlug);
  const [industry] = await db.select().from(industryDirectory).where(eq(industryDirectory.slug, industrySlug)).limit(1);
  if (!industry) throw new TRPCError({ code: "NOT_FOUND", message: "The published template industry is no longer available." });
  const designConfig = (snapshot.designConfig as SiteTemplateDesignConfig | undefined) ?? template.designConfig;
  const published = {
    ...template,
    ...snapshot,
    id: template.id,
    industrySlug,
    industryName: industry.name,
    industryGroup: industry.groupName,
    industrySubcategories: industry.subcategories,
    designConfig,
    supportedPages: normalizeTemplatePages(snapshot.supportedPages ?? template.supportedPages, designConfig.composition),
    supportedFeatures: (snapshot.supportedFeatures as string[] | undefined) ?? template.supportedFeatures,
    sampleContent: sampleContentWithFallback(
      (snapshot.sampleContent as SiteTemplateSampleContent | undefined) ?? template.sampleContent,
      { name: template.name, industryName: industry.name, designConfig },
    ),
    previewConfig: previewConfigWithFallback(
      (snapshot.previewConfig as SiteTemplatePreviewConfig | undefined) ?? template.previewConfig,
    ),
    status: template.status,
    version: template.publishedVersion,
  };
  return { template: published, industry };
}

export async function resolveTemplateSelection(
  db: Database, businessId: number, templateId: string, options: { allowUnavailable?: boolean } = {},
) {
  const { template, industry } = await publishedTemplate(db, templateId);
  if (!options.allowUnavailable && !templateSelectable(template.status, industry.active)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: template.status !== "published"
        ? "Archived templates cannot be selected. Restore the template before offering it to merchants."
        : "This template industry is not active.",
    });
  }
  const [business] = await db.select({ id: businesses.id, name: businesses.name, industryId: businesses.industryId })
    .from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) throw new TRPCError({ code: "NOT_FOUND", message: "Business not found." });
  if (!options.allowUnavailable && !templateIndustryMatches(template.industrySlug, business.industryId)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a template that matches this business category. Change the business category before switching industries." });
  }
  if (!options.allowUnavailable) {
    const plan = await getBusinessPlan(db, businessId);
    if (!templatePlanAllows(plan.code, template.minPlan)) {
      throw new TRPCError({ code: "FORBIDDEN", message: `This template requires the ${template.minPlan} plan or above. Upgrade your plan to select it.` });
    }
  }
  return { template, industry, business, builderConfig: builderConfigFor(template, industry) };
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
    templateIds: z.array(z.string().trim().min(2).max(160)).max(5000).optional(),
    sort: z.enum(["featured","newest","name","popular","relevance"]).default("featured"),
    limit: z.number().int().min(1).max(1500).default(48),
    offset: z.number().int().min(0).max(100000).default(0),
  }).default({ featuredOnly: false, sort: "featured", limit: 48, offset: 0 })).query(async ({ input }) => {
    const db = await database();
    const term = input.search?.toLowerCase() ?? "";
    const conditions: SQL[] = [eq(siteTemplates.status, "published"), eq(industryDirectory.active, true)];
    if (input.industryId) conditions.push(eq(siteTemplates.industrySlug, input.industryId));
    if (input.businessType) conditions.push(sql`${industryDirectory.subcategories} @> ${JSON.stringify([input.businessType])}::jsonb`);
    if (input.group) conditions.push(eq(industryDirectory.groupName, input.group));
    if (input.style) conditions.push(inArray(siteTemplates.style, [input.style, ...(styleFilterAliases[input.style] || [])]));
    if (input.layout) conditions.push(inArray(siteTemplates.layout, [input.layout, ...(layoutFilterAliases[input.layout] || [])]));
    if (input.feature) conditions.push(sql`${siteTemplates.supportedFeatures} @> ${JSON.stringify([input.feature])}::jsonb`);
    if (input.access) conditions.push(eq(siteTemplates.access, input.access));
    if (input.featuredOnly) conditions.push(eq(siteTemplates.featured, true));
    if (input.templateIds) conditions.push(inArray(siteTemplates.id, input.templateIds.length ? input.templateIds : ["__none__"]));
    if (term) {
      const like = `%${term}%`;
      conditions.push(sql`(
        lower(${siteTemplates.name}) like ${like}
        or lower(${siteTemplates.description}) like ${like}
        or lower(${industryDirectory.name}) like ${like}
        or lower(${siteTemplates.style}) like ${like}
        or lower(${siteTemplates.layout}) like ${like}
        or lower(${industryDirectory.subcategories}::text) like ${like}
        or lower(${siteTemplates.supportedFeatures}::text) like ${like}
      )`);
    }
    const where = and(...conditions);
    const [totalRow] = await db.select({ value: count() }).from(siteTemplates)
      .innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(where);
    const orderBy = input.sort === "newest"
      ? [desc(siteTemplates.updatedAt), asc(siteTemplates.name)]
      : input.sort === "name"
        ? [asc(siteTemplates.name)]
        : input.sort === "popular"
          ? [
              sql`(SELECT COUNT(*) FROM "siteTemplateFavorites" favourite WHERE favourite."templateId" = "siteTemplates"."id") DESC`,
              desc(siteTemplates.featured), asc(siteTemplates.sortOrder), asc(siteTemplates.name),
            ]
          : input.sort === "relevance" && term
            ? [
                sql`CASE
                  WHEN lower(${siteTemplates.name}) = ${term} THEN 4
                  WHEN lower(${siteTemplates.name}) LIKE ${`${term}%`} THEN 3
                  WHEN lower(${siteTemplates.name}) LIKE ${`%${term}%`} THEN 2
                  WHEN lower(${siteTemplates.description}) LIKE ${`%${term}%`} THEN 1
                  ELSE 0 END DESC`,
                desc(siteTemplates.featured), asc(siteTemplates.sortOrder), asc(siteTemplates.name),
              ]
            : [desc(siteTemplates.featured), asc(siteTemplates.sortOrder), asc(siteTemplates.name)];
    const rows = await db.select({
      template: siteTemplates,
      industryName: industryDirectory.name,
      industryGroup: industryDirectory.groupName,
      industrySubcategories: industryDirectory.subcategories,
    }).from(siteTemplates)
      .innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(where)
      .orderBy(...orderBy)
      .limit(input.limit)
      .offset(input.offset);
    return {
      items: rows.map(row => ({
        ...row.template,
        industryName: row.industryName,
        industryGroup: row.industryGroup,
        industrySubcategories: row.industrySubcategories,
      })),
      total: Number(totalRow?.value ?? 0),
      offset: input.offset,
      limit: input.limit,
    };
  }),

  facets: publicProcedure.query(async () => {
    const db = await database();
    const industries = await db.select({
      id: industryDirectory.slug,
      name: industryDirectory.name,
      group: industryDirectory.groupName,
      description: industryDirectory.description,
      featured: industryDirectory.featured,
      templates: count(siteTemplates.id),
    }).from(industryDirectory)
      .innerJoin(siteTemplates, and(eq(siteTemplates.industrySlug, industryDirectory.slug), eq(siteTemplates.status, "published")))
      .where(eq(industryDirectory.active, true))
      .groupBy(industryDirectory.slug, industryDirectory.name, industryDirectory.groupName, industryDirectory.description, industryDirectory.featured, industryDirectory.sortOrder)
      .orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name));
    const styles = await db.selectDistinct({ value: siteTemplates.style }).from(siteTemplates)
      .innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(and(eq(siteTemplates.status, "published"), eq(industryDirectory.active, true)))
      .orderBy(asc(siteTemplates.style));
    const layouts = await db.selectDistinct({ value: siteTemplates.layout }).from(siteTemplates)
      .innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(and(eq(siteTemplates.status, "published"), eq(industryDirectory.active, true)))
      .orderBy(asc(siteTemplates.layout));
    const featureRows = await db.execute(sql`
      SELECT DISTINCT jsonb_array_elements_text(template."supportedFeatures") AS feature
      FROM "siteTemplates" template
      INNER JOIN "industryDirectory" industry ON industry."slug" = template."industrySlug"
      WHERE template."status" = 'published' AND industry."active" = true
      ORDER BY feature
    `);
    const businessTypeRows = await db.execute(sql`
      SELECT DISTINCT jsonb_array_elements_text(industry."subcategories") AS type
      FROM "industryDirectory" industry
      WHERE industry."active" = true
      ORDER BY type
    `);
    const features = (featureRows as unknown as Array<{ feature: string }>).map(row => row.feature);
    const businessTypes = (businessTypeRows as unknown as Array<{ type: string }>).map(row => row.type);
    return {
      industries,
      groups: [...new Set(industries.map(row => row.group))],
      styles: styles.map(row => row.value),
      layouts: layouts.map(row => row.value),
      features,
      businessTypes,
      totals: {
        templates: industries.reduce((sum, row) => sum + Number(row.templates), 0),
        industries: industries.length,
      },
    };
  }),

  getPublished: publicProcedure.input(z.object({ id: z.string().trim().min(2).max(160) })).query(async ({ input }) => {
    const db = await database();
    const { template, industry } = await publishedTemplate(db, input.id);
    return {
      ...template,
      builderConfig: builderConfigFor(template, industry),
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
    confirmReplace: z.boolean().default(false),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "storefront");
    const [settings] = await db.select().from(storefrontSettings)
      .where(eq(storefrontSettings.businessId, input.businessId)).limit(1);
    const existingTemplateId = settings?.draftConfig?.templateId ?? settings?.publishedConfig?.templateId ?? null;
    if (existingTemplateId && existingTemplateId !== input.templateId && !input.confirmReplace) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "This will replace the template on your existing website. Confirm the replacement to continue.",
      });
    }
    const { template, business, builderConfig } = await resolveTemplateSelection(db, input.businessId, input.templateId);
    const current = settings?.draftConfig ?? defaultStorefrontConfig(business.name);
    const next: StorefrontConfig = {
      ...current,
      templateId: template.id,
      templateVersion: template.version,
      templateSnapshot: builderConfig.snapshot,
      pages: builderConfig.pages,
      sections: builderConfig.sections,
      fontFamily: builderConfig.designConfig.font,
      heroLayout: builderConfig.designConfig.hero === "center" ? "center" : builderConfig.designConfig.hero === "image" ? "image" : "split",
      primaryColor: builderConfig.designConfig.palette?.[0] || current.primaryColor,
      accentColor: builderConfig.designConfig.palette?.[2] || current.accentColor,
      ctaLabel: builderConfig.sampleContent.ctaLabel || current.ctaLabel,
      description: template.description,
      heroTitle: builderConfig.sampleContent.heroTitle || template.name,
      heroSubtitle: builderConfig.sampleContent.heroSubtitle || current.heroSubtitle,
    };
    await db.insert(storefrontSettings).values({
      businessId: input.businessId, draftConfig: next, isPublished: false,
    }).onConflictDoUpdate({
      target: storefrontSettings.businessId,
      set: { draftConfig: next, updatedAt: new Date() },
    });
    await resetDraftPagesForTemplate(db, input.businessId, next, builderConfig.snapshot);
    await db.insert(auditLogs).values({
      businessId: input.businessId, actorUserId: ctx.user.id,
      action: "template.selected", entityType: "site_template", entityId: template.id,
      metadata: { templateVersion: template.version, replacedTemplateId: existingTemplateId },
    });
    return { success: true as const, templateId: template.id, templateVersion: template.version, builderConfig };
  }),

  adminList: adminProcedure.input(z.object({
    query: z.string().trim().max(160).optional(),
    status: z.enum(["all","draft","published","archived"]).default("all"),
    industryId: z.string().trim().max(80).optional(),
    access: z.enum(["Free","Premium"]).optional(),
    limit: z.number().int().min(1).max(200).default(100),
    offset: z.number().int().min(0).max(100000).default(0),
  }).default({ status: "all", limit: 100, offset: 0 })).query(async ({ input }) => {
    const db = await database();
    const conditions: SQL[] = [];
    if (input.status !== "all") conditions.push(eq(siteTemplates.status, input.status));
    if (input.industryId) conditions.push(eq(siteTemplates.industrySlug, input.industryId));
    if (input.access) conditions.push(eq(siteTemplates.access, input.access));
    if (input.query) {
      const like = `%${input.query.toLowerCase()}%`;
      conditions.push(sql`(
        lower(${siteTemplates.name}) like ${like}
        or lower(${industryDirectory.name}) like ${like}
        or lower(${siteTemplates.style}) like ${like}
      )`);
    }
    const where = conditions.length ? and(...conditions) : undefined;
    const [totalRow] = await db.select({ value: count() }).from(siteTemplates)
      .innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(where);
    const rows = await db.select({
      template: siteTemplates, industryName: industryDirectory.name,
      industryGroup: industryDirectory.groupName, industrySubcategories: industryDirectory.subcategories,
    }).from(siteTemplates)
      .innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(where)
      .orderBy(desc(siteTemplates.updatedAt), asc(siteTemplates.industrySlug), asc(siteTemplates.sortOrder), asc(siteTemplates.name))
      .limit(input.limit)
      .offset(input.offset);
    return {
      items: rows.map(row => ({
        ...row.template, industryName: row.industryName,
        industryGroup: row.industryGroup, industrySubcategories: row.industrySubcategories,
      })),
      total: Number(totalRow?.value ?? 0),
      limit: input.limit,
      offset: input.offset,
    };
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
    const [existing] = await db.select({ id: siteTemplates.id }).from(siteTemplates).where(eq(siteTemplates.id, id)).limit(1);
    if (existing) throw new TRPCError({ code: "CONFLICT", message: "A template with that identifier already exists." });
    const [created] = await db.insert(siteTemplates).values({
      id, industrySlug, ...fields, designConfig: fields.designConfig as SiteTemplateDesignConfig,
      status: "draft", version: 1,
    }).returning();
    await db.insert(siteTemplateVersions).values({ templateId: id, version: 1, snapshot: snapshotOf(created), createdByUserId: ctx.user.id });
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "template.created", entityType: "site_template", entityId: id,
      metadata: { industrySlug },
    });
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
    supportedPages: supportedPagesSchema.optional(),
    supportedFeatures: templateFields.supportedFeatures.optional(),
    sampleContent: sampleContentSchema.optional(),
    previewConfig: previewConfigSchema.optional(),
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
    const nextDesignConfig = (changes.designConfig as SiteTemplateDesignConfig | undefined) ?? current.designConfig;
    const [updated] = await db.update(siteTemplates).set({
      ...changes,
      ...(changes.designConfig ? { designConfig: nextDesignConfig } : {}),
      supportedPages: changes.supportedPages
        ?? (changes.designConfig ? supportedPagesForComposition(nextDesignConfig.composition) : current.supportedPages),
      sampleContent: changes.sampleContent
        ?? (changes.designConfig ? sampleContentForTemplate({
          name: changes.name ?? current.name,
          industryName: nextDesignConfig.industryName,
          composition: nextDesignConfig.composition,
          sections: nextDesignConfig.sections,
          categories: nextDesignConfig.modules,
        }) : current.sampleContent),
      previewConfig: changes.previewConfig ?? current.previewConfig,
      version: nextVersion,
      status: current.status === "published" ? "draft" : current.status,
      publishedAt: null,
      updatedAt: new Date(),
    }).where(eq(siteTemplates.id, id)).returning();
    await db.insert(siteTemplateVersions).values({
      templateId: id, version: nextVersion, snapshot: snapshotOf(updated), createdByUserId: ctx.user.id,
    });
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "template.updated", entityType: "site_template", entityId: id,
      metadata: { version: nextVersion, industrySlug: updated.industrySlug },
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
      featured: false, publishedAt: null, publishedVersion: null,
      createdAt: new Date(), updatedAt: new Date(),
    }).returning();
    await db.insert(siteTemplateVersions).values({ templateId: id, version: 1, snapshot: snapshotOf(copy), createdByUserId: ctx.user.id });
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "template.duplicated", entityType: "site_template", entityId: id,
      metadata: { sourceTemplateId: source.id },
    });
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
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: `template.${input.action}`, entityType: "site_template", entityId: input.id,
      metadata: { version: updated.version, status },
    });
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
    const designConfig = (snapshot.designConfig as SiteTemplateDesignConfig | undefined) ?? current.designConfig;
    const [updated] = await db.update(siteTemplates).set({
      ...(snapshot as Partial<typeof siteTemplates.$inferInsert>),
      supportedPages: normalizeTemplatePages(snapshot.supportedPages ?? current.supportedPages, designConfig.composition),
      sampleContent: sampleContentWithFallback(
        (snapshot.sampleContent as SiteTemplateSampleContent | undefined) ?? current.sampleContent,
        { name: (snapshot.name as string | undefined) ?? current.name, industryName: designConfig.industryName, designConfig },
      ),
      previewConfig: previewConfigWithFallback(
        (snapshot.previewConfig as SiteTemplatePreviewConfig | undefined) ?? current.previewConfig,
      ),
      version: nextTemplateVersion(current.version), status: "draft", publishedAt: null, updatedAt: new Date(),
    }).where(eq(siteTemplates.id, input.id)).returning();
    await db.insert(siteTemplateVersions).values({
      templateId: input.id, version: updated.version, snapshot: snapshotOf(updated), createdByUserId: ctx.user.id,
    });
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "template.version_restored", entityType: "site_template", entityId: input.id,
      metadata: { restoredVersion: input.version, newVersion: updated.version },
    });
    return updated;
  }),
});
