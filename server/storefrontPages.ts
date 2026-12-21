import { and, asc, eq } from "drizzle-orm";
import {
  businesses, industryDirectory, siteTemplates, storefrontPages, storefrontSettings,
  type StorefrontConfig,
} from "../drizzle/schema";
import { getDb } from "./db";
import { defaultStorefrontConfig, hydrateStorefrontConfig } from "./storefrontDefaults";
import {
  defaultPagesForTemplate, type SectionDefaultsContext, type StorefrontPageRecord,
} from "../shared/storefrontContent";
import type { TemplateSnapshot } from "../shared/templateMetadata";
import { storefrontDesignFor } from "../shared/storefrontDesign";

export type PlatformDb = NonNullable<Awaited<ReturnType<typeof getDb>>>;

type TemplateLike = Pick<
  TemplateSnapshot,
  "supportedPages" | "designConfig" | "sampleContent" | "designKey" | "industrySlug" | "industryGroup" | "name"
>;

export async function loadDraftPages(db: PlatformDb, businessId: number): Promise<StorefrontPageRecord[]> {
  return db.select().from(storefrontPages)
    .where(eq(storefrontPages.businessId, businessId))
    .orderBy(asc(storefrontPages.sortOrder), asc(storefrontPages.id));
}

export async function loadPublishedPages(db: PlatformDb, businessId: number): Promise<StorefrontPageRecord[]> {
  const [settings] = await db.select({ publishedPages: storefrontSettings.publishedPages })
    .from(storefrontSettings).where(eq(storefrontSettings.businessId, businessId)).limit(1);
  return settings?.publishedPages ?? [];
}

export async function loadTemplateForBusiness(db: PlatformDb, businessId: number): Promise<{
  config: StorefrontConfig;
  snapshot: TemplateLike | null;
  businessName: string;
  industryName: string;
  industryGroup: string;
  industryModules: string[];
  settingsExists: boolean;
}> {
  const [business] = await db.select({
    name: businesses.name, industryId: businesses.industryId, description: businesses.description,
  }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (!business) throw new Error("Business not found.");
  const [industry] = await db.select({
    name: industryDirectory.name, groupName: industryDirectory.groupName, modules: industryDirectory.modules,
  }).from(industryDirectory).where(eq(industryDirectory.slug, business.industryId)).limit(1);
  const [settings] = await db.select().from(storefrontSettings)
    .where(eq(storefrontSettings.businessId, businessId)).limit(1);
  const config = settings?.draftConfig ?? defaultStorefrontConfig(business.name);
  let snapshot = (config.templateSnapshot ?? null) as TemplateLike | null;
  if (!snapshot && config.templateId) {
    const [template] = await db.select({
      supportedPages: siteTemplates.supportedPages,
      designConfig: siteTemplates.designConfig,
      sampleContent: siteTemplates.sampleContent,
      designKey: siteTemplates.designKey,
      industrySlug: siteTemplates.industrySlug,
      industryGroup: industryDirectory.groupName,
      name: siteTemplates.name,
    }).from(siteTemplates)
      .innerJoin(industryDirectory, eq(siteTemplates.industrySlug, industryDirectory.slug))
      .where(eq(siteTemplates.id, config.templateId)).limit(1);
    snapshot = template ?? null;
  }
  return {
    config,
    snapshot,
    businessName: business.name,
    industryName: industry?.name ?? business.industryId,
    industryGroup: industry?.groupName ?? "Commerce",
    industryModules: industry?.modules ?? [],
    settingsExists: Boolean(settings),
  };
}

export function sectionContextFor(input: {
  businessName: string;
  industryName: string;
  industryGroup: string;
  industryModules: string[];
  snapshot: TemplateLike | null;
  config: StorefrontConfig;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
}): SectionDefaultsContext {
  const design = input.snapshot?.designConfig;
  const categories = input.snapshot?.sampleContent?.categories?.length
    ? input.snapshot.sampleContent.categories
    : design?.modules?.length ? design.modules : input.industryModules;
  return {
    businessName: input.businessName,
    industryName: input.industryName,
    industryGroup: input.industryGroup,
    modules: design?.modules?.length ? design.modules : input.industryModules,
    categories,
    design: storefrontDesignFor({
      designKey: input.snapshot?.designKey ?? input.config.designRecipe ?? null,
      industrySlug: input.snapshot?.industrySlug ?? null,
      industryGroup: input.snapshot?.industryGroup ?? input.industryGroup,
    }),
    heroTitle: input.config.heroTitle,
    heroSubtitle: input.config.heroSubtitle,
    ctaLabel: input.config.ctaLabel,
    heroImageUrl: input.config.heroImageUrl,
    logoUrl: input.config.logoUrl,
    phone: input.phone,
    email: input.email,
    address: input.address,
    city: input.city,
    state: input.state,
  };
}

export async function ensureDraftPages(db: PlatformDb, businessId: number): Promise<StorefrontPageRecord[]> {
  const existing = await loadDraftPages(db, businessId);
  if (existing.length) return existing;
  const loaded = await loadTemplateForBusiness(db, businessId);
  const [business] = await db.select({
    phone: businesses.phone, contactEmail: businesses.contactEmail, address: businesses.address,
    city: businesses.city, state: businesses.state, description: businesses.description,
  }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  const config = hydrateStorefrontConfig(loaded.config, {
    businessName: loaded.businessName,
    industryName: loaded.industryName,
    industryGroup: loaded.industryGroup,
    description: business?.description,
  });
  const supportedPages = loaded.snapshot?.supportedPages?.length
    ? loaded.snapshot.supportedPages
    : loaded.industryGroup === "Commerce"
      ? ["Home", "Shop", "About", "Contact"]
      : ["Home", "Services", "About", "Contact"];
  const defaults = defaultPagesForTemplate({
    supportedPages,
    context: sectionContextFor({
      businessName: loaded.businessName,
      industryName: loaded.industryName,
      industryGroup: loaded.industryGroup,
      industryModules: loaded.industryModules,
      snapshot: loaded.snapshot,
      config,
      phone: business?.phone,
      email: business?.contactEmail,
      address: business?.address,
      city: business?.city,
      state: business?.state,
    }),
  });
  await db.transaction(async tx => {
    await tx.insert(storefrontSettings).values({ businessId, draftConfig: config, isPublished: false })
      .onConflictDoUpdate({ target: storefrontSettings.businessId, set: { draftConfig: config, updatedAt: new Date() } });
    await tx.insert(storefrontPages).values(defaults.map(page => ({ ...page, businessId })))
      .onConflictDoNothing({ target: [storefrontPages.businessId, storefrontPages.slug] });
  });
  return loadDraftPages(db, businessId);
}

export async function resetDraftPagesForTemplate(
  db: PlatformDb,
  businessId: number,
  config: StorefrontConfig,
  snapshot: TemplateLike | null,
): Promise<StorefrontPageRecord[]> {
  const loaded = await loadTemplateForBusiness(db, businessId);
  const [business] = await db.select({
    phone: businesses.phone, contactEmail: businesses.contactEmail, address: businesses.address,
    city: businesses.city, state: businesses.state, description: businesses.description,
  }).from(businesses).where(eq(businesses.id, businessId)).limit(1);
  const supportedPages = snapshot?.supportedPages?.length
    ? snapshot.supportedPages
    : loaded.industryGroup === "Commerce"
      ? ["Home", "Shop", "About", "Contact"]
      : ["Home", "Services", "About", "Contact"];
  const defaults = defaultPagesForTemplate({
    supportedPages,
    context: sectionContextFor({
      businessName: loaded.businessName,
      industryName: loaded.industryName,
      industryGroup: loaded.industryGroup,
      industryModules: loaded.industryModules,
      snapshot,
      config,
      phone: business?.phone,
      email: business?.contactEmail,
      address: business?.address,
      city: business?.city,
      state: business?.state,
    }),
  });
  return db.transaction(async tx => {
    await tx.delete(storefrontPages).where(eq(storefrontPages.businessId, businessId));
    if (defaults.length) {
      await tx.insert(storefrontPages).values(defaults.map(page => ({ ...page, businessId })));
    }
    return tx.select().from(storefrontPages)
      .where(eq(storefrontPages.businessId, businessId))
      .orderBy(asc(storefrontPages.sortOrder), asc(storefrontPages.id));
  });
}

export async function findPublishedPage(
  db: PlatformDb,
  businessId: number,
  slug: string,
): Promise<StorefrontPageRecord | null> {
  const pages = await loadPublishedPages(db, businessId);
  if (!pages.length) return null;
  return pages.find(page => page.slug === slug) ?? null;
}

export async function publishedPageSlugs(db: PlatformDb, businessId: number): Promise<Array<{ slug: string; updatedAt: Date }>> {
  const pages = await loadPublishedPages(db, businessId);
  return pages.filter(page => page.visible).map(page => ({ slug: page.slug, updatedAt: new Date() }));
}
