import { COOKIE_NAME } from "@shared/const";
import { assistantRouter } from "./assistantRouter";
import { communicationsRouter } from "./communicationsRouter";
import { paymentRouter } from "./paymentRouter";
import { shippingRouter } from "./shippingRouter";
import { subscriptionRouter } from "./subscriptionRouter";
import { storefrontRouter } from "./storefrontRouter";
import { supportRouter } from "./supportRouter";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { businessRouter, businessTeamRouter, productRouter, categoryRouter, customerRouter, serviceRouter, orderRouter, bookingRouter, inventoryRouter, onboardingRouter, platformAdminRouter } from "./platformRouter";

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
        loginMethod: user.loginMethod,
        role: user.role,
      };
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  businesses: businessRouter,\n  team: businessTeamRouter,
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
  onboarding: onboardingRouter,
  platformAdmin: platformAdminRouter,
  assistant: assistantRouter,
  communications: communicationsRouter,
  support: supportRouter,
});

export type AppRouter = typeof appRouter;
