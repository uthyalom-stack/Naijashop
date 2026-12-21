import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { assistantRouter } from "./assistantRouter";
import { communicationsRouter } from "./communicationsRouter";
import { paymentRouter } from "./paymentRouter";
import { shippingRouter } from "./shippingRouter";
import { subscriptionRouter } from "./subscriptionRouter";
import { storefrontRouter } from "./storefrontRouter";
import { supportRouter } from "./supportRouter";
import { websiteBuilderRouter } from "./websiteBuilderRouter";
import { industryDirectoryRouter } from "./industryRouter";
import { industryWorkspaceRouter } from "./industryWorkspaceRouter";
import { templateRouter } from "./templateRouter";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { hashPassword, verifyPassword } from "./_core/localAuth";
import * as db from "./db";
import { businessRouter, businessTeamRouter, productRouter, categoryRouter, customerRouter, serviceRouter, orderRouter, bookingRouter, inventoryRouter, onboardingRouter, platformAdminRouter, mediaRouter, workspaceRouter } from "./platformRouter";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => {
      const user = ctx.user;
      if (!user) return null;
      return {
        id: user.id,
        openId: user.openId,
        name: user.name,
        email: user.email,
        mfaEnabled: user.mfaEnabled,
        loginMethod: user.loginMethod,
        role: user.role,
      };
    }),
    updateProfile: protectedProcedure.input(z.object({ name: z.string().trim().min(2).max(120) })).mutation(async ({ ctx, input }) => {
      return db.updateUserProfile(ctx.user.id, input.name);
    }),
    changePassword: protectedProcedure.input(z.object({ currentPassword: z.string().min(1).max(128), newPassword: z.string().min(12).max(128) })).mutation(async ({ ctx, input }) => {
      const user = await db.getUserByOpenId(ctx.user.openId);
      if (!user?.passwordHash || !(await verifyPassword(input.currentPassword, user.passwordHash))) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Your current password is incorrect." });
      }
      await db.updateUserPassword(ctx.user.id, await hashPassword(input.newPassword));
      return { success: true as const };
    }),
    logoutAll: protectedProcedure.mutation(async ({ ctx }) => {
      await db.revokeUserSessions(ctx.user.id);
      return { success: true as const };
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  industryDirectory: industryDirectoryRouter,
  industryWorkspace: industryWorkspaceRouter,
  templates: templateRouter,
  businesses: businessRouter,
  team: businessTeamRouter,
  media: mediaRouter,
  workspace: workspaceRouter,
  products: productRouter,
  categories: categoryRouter,
  customers: customerRouter,
  services: serviceRouter,
  orders: orderRouter,
  bookings: bookingRouter,
  inventory: inventoryRouter,
  payments: paymentRouter,
  shipping: shippingRouter,
  billing: subscriptionRouter,
  storefront: storefrontRouter,
  websiteBuilder: websiteBuilderRouter,
  onboarding: onboardingRouter,
  platformAdmin: platformAdminRouter,
  assistant: assistantRouter,
  communications: communicationsRouter,
  support: supportRouter,
});

export type AppRouter = typeof appRouter;
