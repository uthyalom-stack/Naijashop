import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  auditLogs, businesses, industryDirectory, onboardingDrafts, onboardingRequests,
  siteTemplateFavorites, siteTemplates, storefrontSettings,
} from "../drizzle/schema";
import { refreshTemplatesForIndustry, seedTemplatesForIndustry } from "./templateSeeds";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";

const groups = ["Commerce", "Food & hospitality", "Services", "Property & mobility", "Creative & professional"] as const;
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

function toIndustry(row: typeof industryDirectory.$inferSelect) {
  return {
    id: row.slug,
    name: row.name,
    description: row.description,
    group: row.groupName,
    subcategories: row.subcategories,
    modules: row.modules,
    sortOrder: row.sortOrder,
    active: row.active,
    featured: row.featured,
    isSystem: row.isSystem,
    createdAt: row.createdAt,
  };
}

type IndustryRecord = ReturnType<typeof toIndustry>;

function groupDirectory(rows: IndustryRecord[]) {
  return groups.map(group => ({
    name: group,
    industries: rows.filter(row => row.group === group),
  })).filter(group => group.industries.length > 0);
}

export async function assertActiveIndustry(db: NonNullable<Awaited<ReturnType<typeof getDb>>>, industryId: string, businessType?: string | null) {
  const [industry] = await db.select().from(industryDirectory).where(and(eq(industryDirectory.slug, industryId), eq(industryDirectory.active, true))).limit(1);
  if (!industry) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose an active business category from the industry directory." });
  if (businessType && industry.subcategories.length && !industry.subcategories.includes(businessType)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a business type that belongs to the selected category." });
  }
}

export const industryDirectoryRouter = router({
  list: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const rows = await db.select().from(industryDirectory).where(eq(industryDirectory.active, true))
      .orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name));
    return rows.map(toIndustry);
  }),

  directory: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const rows = await db.select().from(industryDirectory).where(eq(industryDirectory.active, true))
      .orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name));
    const counts = await db.select({ slug: siteTemplates.industrySlug, total: count() })
      .from(siteTemplates).where(eq(siteTemplates.status, "published")).groupBy(siteTemplates.industrySlug);
    const countMap = new Map(counts.map(row => [row.slug, Number(row.total)]));
    const industries = rows.map(row => ({ ...toIndustry(row), templateCount: countMap.get(row.slug) ?? 0 }));
    return { groups: groupDirectory(industries), industries };
  }),

  discover: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const active = await db.select().from(industryDirectory).where(eq(industryDirectory.active, true))
      .orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name));
    const bySlug = new Map(active.map(row => [row.slug, row]));

    const [featuredTemplateRows, favouriteRows, selectionRows, recentRows] = await Promise.all([
      db.select({ slug: siteTemplates.industrySlug, total: count() }).from(siteTemplates)
        .where(and(eq(siteTemplates.status, "published"), eq(siteTemplates.featured, true)))
        .groupBy(siteTemplates.industrySlug).orderBy(desc(count())).limit(12),
      db.select({ slug: siteTemplates.industrySlug, total: count() }).from(siteTemplateFavorites)
        .innerJoin(siteTemplates, eq(siteTemplateFavorites.templateId, siteTemplates.id))
        .where(eq(siteTemplates.status, "published"))
        .groupBy(siteTemplates.industrySlug).orderBy(desc(count())).limit(24),
      db.select({ slug: siteTemplates.industrySlug, total: count() }).from(storefrontSettings)
        .innerJoin(siteTemplates, sql`${siteTemplates.id} = ${storefrontSettings.draftConfig}->>'templateId'`)
        .where(eq(siteTemplates.status, "published"))
        .groupBy(siteTemplates.industrySlug).orderBy(desc(count())).limit(24),
      db.select().from(industryDirectory).where(eq(industryDirectory.active, true))
        .orderBy(desc(industryDirectory.createdAt), asc(industryDirectory.name)).limit(12),
    ]);

    const adminFeatured = active.filter(row => row.featured).slice(0, 12);
    const featured = (adminFeatured.length
      ? adminFeatured
      : featuredTemplateRows.map(row => bySlug.get(row.slug)).filter((row): row is typeof active[number] => Boolean(row))
    ).map(toIndustry);

    const usage = new Map<string, number>();
    for (const row of [...favouriteRows, ...selectionRows]) {
      usage.set(row.slug, (usage.get(row.slug) ?? 0) + Number(row.total));
    }
    const popular = [...usage.entries()]
      .filter(([slug]) => bySlug.has(slug))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 12)
      .map(([slug]) => toIndustry(bySlug.get(slug)!));

    return {
      featured,
      popular,
      recentlyAdded: recentRows.map(toIndustry),
      groups: groupDirectory(active.map(toIndustry)),
      related: active.reduce<Record<string, IndustryRecord[]>>((result, row) => {
        result[row.groupName] ||= [];
        if (result[row.groupName].length < 12) result[row.groupName].push(toIndustry(row));
        return result;
      }, {}),
    };
  }),

  related: publicProcedure.input(z.object({ slug: z.string().trim().min(2).max(80) })).query(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const [current] = await db.select().from(industryDirectory)
      .where(and(eq(industryDirectory.slug, input.slug), eq(industryDirectory.active, true))).limit(1);
    if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Industry category not found." });
    const rows = await db.select().from(industryDirectory)
      .where(and(eq(industryDirectory.groupName, current.groupName), eq(industryDirectory.active, true)))
      .orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name));
    return rows.filter(row => row.slug !== current.slug).slice(0, 8).map(toIndustry);
  }),

  adminList: adminProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const [rows, templateCounts, businessCounts] = await Promise.all([
      db.select().from(industryDirectory).orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name)),
      db.select({ slug: siteTemplates.industrySlug, total: count() }).from(siteTemplates).groupBy(siteTemplates.industrySlug),
      db.select({ slug: businesses.industryId, total: count() }).from(businesses).groupBy(businesses.industryId),
    ]);
    const templateMap = new Map(templateCounts.map(row => [row.slug, Number(row.total)]));
    const businessMap = new Map(businessCounts.map(row => [row.slug, Number(row.total)]));
    return rows.map(row => ({
      ...toIndustry(row),
      templateCount: templateMap.get(row.slug) ?? 0,
      businessCount: businessMap.get(row.slug) ?? 0,
    }));
  }),

  create: adminProcedure.input(z.object({
    name: z.string().trim().min(2).max(120),
    slug: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(600).optional(),
    group: z.enum(groups),
    subcategories: z.array(z.string().trim().min(2).max(100)).min(1).max(40),
    modules: z.array(z.string().trim().min(2).max(80)).max(30).default([]),
    featured: z.boolean().default(false),
    active: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10000).default(1000),
  })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const slug = slugify(input.slug || input.name);
    if (!slug) throw new TRPCError({ code: "BAD_REQUEST", message: "A valid industry slug is required." });
    const [existing] = await db.select({ slug: industryDirectory.slug }).from(industryDirectory)
      .where(eq(industryDirectory.slug, slug)).limit(1);
    if (existing) throw new TRPCError({ code: "CONFLICT", message: "An industry with that slug already exists." });
    const [created] = await db.insert(industryDirectory).values({
      slug, name: input.name, description: input.description ?? "",
      groupName: input.group, subcategories: [...new Set(input.subcategories)],
      modules: [...new Set(input.modules)], sortOrder: input.sortOrder,
      featured: input.featured, active: input.active, isSystem: false,
    }).returning();
    try {
      await seedTemplatesForIndustry(db, created);
    } catch (error) {
      await db.delete(industryDirectory).where(eq(industryDirectory.slug, created.slug));
      throw error;
    }
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "industry.created", entityType: "industry", entityId: created.slug,
      metadata: { group: created.groupName },
    });
    return toIndustry(created);
  }),

  update: adminProcedure.input(z.object({
    slug: z.string().trim().min(2).max(80),
    newSlug: z.string().trim().min(2).max(80).optional(),
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(600).optional(),
    group: z.enum(groups).optional(),
    subcategories: z.array(z.string().trim().min(2).max(100)).min(1).max(40).optional(),
    modules: z.array(z.string().trim().min(2).max(80)).max(30).optional(),
    sortOrder: z.number().int().min(0).max(10000).optional(),
    active: z.boolean().optional(),
    featured: z.boolean().optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const { slug, newSlug, group, ...rest } = input;
    const [previous] = await db.select().from(industryDirectory).where(eq(industryDirectory.slug, slug)).limit(1);
    if (!previous) throw new TRPCError({ code: "NOT_FOUND", message: "Industry category not found." });
    const nextSlug = newSlug ? slugify(newSlug) : previous.slug;
    if (!nextSlug) throw new TRPCError({ code: "BAD_REQUEST", message: "A valid industry slug is required." });
    if (nextSlug !== previous.slug) {
      const [conflict] = await db.select({ slug: industryDirectory.slug }).from(industryDirectory)
        .where(eq(industryDirectory.slug, nextSlug)).limit(1);
      if (conflict) throw new TRPCError({ code: "CONFLICT", message: "An industry with that slug already exists." });
    }
    const [updated] = await db.update(industryDirectory).set({
      ...rest,
      slug: nextSlug,
      ...(rest.subcategories ? { subcategories: [...new Set(rest.subcategories)] } : {}),
      ...(rest.modules ? { modules: [...new Set(rest.modules)] } : {}),
      ...(group ? { groupName: group } : {}),
      updatedAt: new Date(),
    }).where(eq(industryDirectory.slug, previous.slug)).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Industry category not found." });
    if (nextSlug !== previous.slug) {
      await Promise.all([
        db.update(businesses).set({ industryId: nextSlug }).where(eq(businesses.industryId, previous.slug)),
        db.update(onboardingDrafts).set({ industryId: nextSlug }).where(eq(onboardingDrafts.industryId, previous.slug)),
        db.update(onboardingRequests).set({ industryId: nextSlug }).where(eq(onboardingRequests.industryId, previous.slug)),
      ]);
    }
    if (input.name || input.group || input.modules || nextSlug !== previous.slug) await refreshTemplatesForIndustry(db, previous, updated);
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "industry.updated", entityType: "industry", entityId: updated.slug,
      metadata: { previousSlug: previous.slug, active: updated.active, featured: updated.featured },
    });
    return toIndustry(updated);
  }),

  delete: adminProcedure.input(z.object({ slug: z.string().trim().min(2).max(80) })).mutation(async ({ ctx, input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const [industry] = await db.select().from(industryDirectory).where(eq(industryDirectory.slug, input.slug)).limit(1);
    if (!industry) throw new TRPCError({ code: "NOT_FOUND", message: "Industry category not found." });
    const [[templateCount], [businessCount], [draftCount], [requestCount]] = await Promise.all([
      db.select({ value: count() }).from(siteTemplates).where(eq(siteTemplates.industrySlug, input.slug)),
      db.select({ value: count() }).from(businesses).where(eq(businesses.industryId, input.slug)),
      db.select({ value: count() }).from(onboardingDrafts).where(eq(onboardingDrafts.industryId, input.slug)),
      db.select({ value: count() }).from(onboardingRequests).where(eq(onboardingRequests.industryId, input.slug)),
    ]);
    const references = Number(templateCount?.value ?? 0) + Number(businessCount?.value ?? 0)
      + Number(draftCount?.value ?? 0) + Number(requestCount?.value ?? 0);
    if (references > 0) {
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: `This industry is referenced by ${Number(templateCount?.value ?? 0)} templates and ${Number(businessCount?.value ?? 0)} businesses. Deactivate it instead of deleting it.`,
      });
    }
    await db.delete(industryDirectory).where(eq(industryDirectory.slug, input.slug));
    await db.insert(auditLogs).values({
      actorUserId: ctx.user.id, action: "industry.deleted", entityType: "industry", entityId: input.slug,
    });
    return { success: true as const };
  }),
});
