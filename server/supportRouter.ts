import { and, desc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { supportTickets } from "../drizzle/schema";
import { assertBusinessAccess } from "./platformRouter";
import { protectedProcedure, router } from "./_core/trpc";

export const supportRouter = router({
  create: protectedProcedure.input(z.object({
    businessId: z.number().int().positive(),
    subject: z.string().trim().min(4).max(180),
    message: z.string().trim().min(10).max(5000),
    priority: z.enum(["low", "normal", "high"]).default("normal"),
  })).mutation(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, true, "support");
    const [ticket] = await db.insert(supportTickets).values({
      businessId: input.businessId, createdByUserId: ctx.user.id,
      subject: input.subject, message: input.message, priority: input.priority,
    }).returning();
    return ticket;
  }),
  list: protectedProcedure.input(z.object({ businessId: z.number().int().positive() })).query(async ({ ctx, input }) => {
    const db = await assertBusinessAccess(input.businessId, ctx.user.id, false, "support");
    return db.select().from(supportTickets).where(and(
      eq(supportTickets.businessId, input.businessId),
      eq(supportTickets.createdByUserId, ctx.user.id),
    )).orderBy(desc(supportTickets.createdAt));
  }),
});
