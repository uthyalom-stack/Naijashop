import { and, asc, count, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { industryDirectory, siteTemplateFavorites, siteTemplates } from "../drizzle/schema";
import { refreshTemplatesForIndustry, seedTemplatesForIndustry } from "./templateSeeds";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { getDb } from "./db";

const groups = ["Commerce", "Food & hospitality", "Services", "Property & mobility", "Creative & professional"] as const;
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/\\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

function toIndustry(row: typeof industryDirectory.$inferSelect) {
  return { id: row.slug, name: row.name, group: row.groupName, subcategories: row.subcategories, modules: row.modules, sortOrder: row.sortOrder, active: row.active, isSystem: row.isSystem };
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
  discover: publicProcedure.query(async () => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const active = await db.select().from(industryDirectory).where(eq(industryDirectory.active, true));
    const bySlug = new Map(active.map(row => [row.slug, row]));
    const [featuredRows, popularRows, recentRows] = await Promise.all([
      db.select({ slug: siteTemplates.industrySlug, total: count() }).from(siteTemplates)
        .where(and(eq(siteTemplates.status, "published"), eq(siteTemplates.featured, true)))
        .groupBy(siteTemplates.industrySlug).orderBy(desc(count())).limit(12),
      db.select({ slug: siteTemplates.industrySlug, total: count() }).from(siteTemplateFavorites)
        .innerJoin(siteTemplates, eq(siteTemplateFavorites.templateId, siteTemplates.id))
        .where(eq(siteTemplates.status, "published"))
        .groupBy(siteTemplates.industrySlug).orderBy(desc(count())).limit(12),
      db.select().from(industryDirectory).where(eq(industryDirectory.active, true))
        .orderBy(desc(industryDirectory.createdAt), asc(industryDirectory.name)).limit(12),
    ]);
    const featured = featuredRows.map(row => bySlug.get(row.slug)).filter((row): row is typeof active[number] => Boolean(row));
    const popular = popularRows.map(row => bySlug.get(row.slug)).filter((row): row is typeof active[number] => Boolean(row));
    const recent = recentRows;
    const related = active.reduce<Record<string, ReturnType<typeof toIndustry>[]>>((result, row) => {
      result[row.groupName] ||= [];
      if (result[row.groupName].length < 8) result[row.groupName].push(toIndustry(row));
      return result;
    }, {});
    return {
      featured: featured.map(toIndustry),
      popular: popular.map(toIndustry),
      recentlyAdded: recent.map(toIndustry),
      related,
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
    const rows = await db.select().from(industryDirectory).orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name));
    return rows.map(toIndustry);
  }),
  create: adminProcedure.input(z.object({
    name: z.string().trim().min(2).max(120),
    slug: z.string().trim().min(2).max(80).optional(),
    group: z.enum(groups),
    subcategories: z.array(z.string().trim().min(2).max(100)).min(1).max(40),
    modules: z.array(z.string().trim().min(2).max(80)).max(30).default([]),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const slug = slugify(input.slug || input.name);
    if (!slug) throw new TRPCError({ code: "BAD_REQUEST", message: "A valid industry slug is required." });
    const [created] = await db.insert(industryDirectory).values({
      slug, name: input.name, groupName: input.group, subcategories: [...new Set(input.subcategories)],
      modules: [...new Set(input.modules)], sortOrder: 1000, isSystem: false,
    }).returning();
    try {
      await seedTemplatesForIndustry(db, created);
    } catch (error) {
      await db.delete(industryDirectory).where(eq(industryDirectory.slug, created.slug));
      throw error;
    }
    return toIndustry(created);
  }),
  update: adminProcedure.input(z.object({
    slug: z.string().trim().min(2).max(80),
    name: z.string().trim().min(2).max(120).optional(),
    group: z.enum(groups).optional(),
    subcategories: z.array(z.string().trim().min(2).max(100)).min(1).max(40).optional(),
    modules: z.array(z.string().trim().min(2).max(80)).max(30).optional(),
    sortOrder: z.number().int().min(0).max(10000).optional(),
    active: z.boolean().optional(),
  })).mutation(async ({ input }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const { slug, group, ...rest } = input;
    const [previous] = await db.select().from(industryDirectory).where(eq(industryDirectory.slug, slug)).limit(1);
    if (!previous) throw new TRPCError({ code: "NOT_FOUND", message: "Industry category not found." });
    const [updated] = await db.update(industryDirectory).set({
      ...rest, ...(group ? { groupName: group } : {}), updatedAt: new Date(),
    }).where(eq(industryDirectory.slug, slug)).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Industry category not found." });
    if (input.name || input.group || input.modules) await refreshTemplatesForIndustry(db, previous, updated);
    return toIndustry(updated);
  }),
});
