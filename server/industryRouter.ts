import { and, asc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { industryDirectory } from "../drizzle/schema";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";

const groups = ["Commerce", "Food & hospitality", "Services", "Property & mobility", "Creative & professional"] as const;
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

function toIndustry(row: typeof industryDirectory.$inferSelect) {
  return { id: row.slug, name: row.name, group: row.groupName, subcategories: row.subcategories, modules: row.modules, sortOrder: row.sortOrder, active: row.active, isSystem: row.isSystem };
}

export async function assertActiveIndustry(db: any, industryId: string, businessType?: string | null) {
  const [industry] = await db.select().from(industryDirectory).where(and(eq(industryDirectory.slug, industryId), eq(industryDirectory.active, true))).limit(1);
  if (!industry) throw new TRPCError({ code: "BAD_REQUEST", message: "Choose an active business category from the industry directory." });
  if (businessType && industry.subcategories.length && !industry.subcategories.includes(businessType)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Choose a business type that belongs to the selected category." });
  }
}

export const industryDirectoryRouter = router({
  list: publicProcedure.query(async ({ ctx }) => {
    const db = await (await import("./db")).getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const rows = await db.select().from(industryDirectory).where(eq(industryDirectory.active, true))
      .orderBy(asc(industryDirectory.sortOrder), asc(industryDirectory.name));
    return rows.map(toIndustry);
  }),
  adminList: adminProcedure.query(async () => {
    const db = await (await import("./db")).getDb();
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
  })).mutation(async ({ ctx, input }) => {
    const db = await (await import("./db")).getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const slug = slugify(input.slug || input.name);
    if (!slug) throw new TRPCError({ code: "BAD_REQUEST", message: "A valid industry slug is required." });
    const [created] = await db.insert(industryDirectory).values({
      slug, name: input.name, groupName: input.group, subcategories: [...new Set(input.subcategories)],
      modules: [...new Set(input.modules)], sortOrder: 1000, isSystem: false,
    }).returning();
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
  })).mutation(async ({ ctx, input }) => {
    const db = await (await import("./db")).getDb();
    if (!db) throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: "Industry directory is temporarily unavailable." });
    const { slug, group, ...rest } = input;
    const [updated] = await db.update(industryDirectory).set({
      ...rest, ...(group ? { groupName: group } : {}), updatedAt: new Date(),
    }).where(eq(industryDirectory.slug, slug)).returning();
    if (!updated) throw new TRPCError({ code: "NOT_FOUND", message: "Industry category not found." });
    return toIndustry(updated);
  }),
});
