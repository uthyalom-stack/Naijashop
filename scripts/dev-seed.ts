import { and, eq } from "drizzle-orm";
import { businesses, products, siteTemplates, storefrontSettings, users } from "../drizzle/schema";
import { getDb } from "../server/db";
import { hashPassword } from "../server/_core/localAuth";
import { ensureFreeSubscription } from "../server/subscriptions";
import { defaultStorefrontConfig, hydrateStorefrontConfig } from "../server/storefrontDefaults";
import { resetDraftPagesForTemplate } from "../server/storefrontPages";
import { resolveTemplateSelection } from "../server/templateRouter";

const email = "owner@solemate.test";
const password = "demo-password-123";

async function main() {
  const db = await getDb();
  if (!db) throw new Error("DATABASE_URL is required.");
  let [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user) {
    [user] = await db.insert(users).values({
      openId: `local_demo_${Date.now()}`, name: "Tayo Oladimeji", email,
      passwordHash: await hashPassword(password), emailVerifiedAt: new Date(),
      loginMethod: "password", role: "user",
    }).returning();
    console.log("Created demo user.");
  }
  if (!user) throw new Error("Demo user could not be created.");

  let [business] = await db.select().from(businesses).where(eq(businesses.ownerUserId, user.id)).limit(1);
  if (!business) {
    [business] = await db.insert(businesses).values({
      ownerUserId: user.id, name: "SoleMate", slug: `solemate-${user.id}`,
      industryId: "footwear", businessType: "Sneakers", contactEmail: email,
      phone: "+234 801 234 5678", address: "14 Adeola Odeku Street", city: "Lagos", state: "Lagos",
      description: "Thoughtfully made footwear for full days and the in-between.",
      onboardingCompletedAt: new Date(),
    }).returning();
    console.log("Created demo business.");
  }
  if (!business) throw new Error("Demo business could not be created.");
  await ensureFreeSubscription(db, business.id);

  const existingProducts = await db.select({ id: products.id }).from(products).where(eq(products.businessId, business.id)).limit(1);
  if (!existingProducts.length) {
    await db.insert(products).values([
      { businessId: business.id, name: "Atlas Runner — Onyx", sku: "SM-ATR-ONYX", category: "Sneakers", price: "68500.00", stockQuantity: 18, images: ["/assets/solemate-sneaker.webp"] },
      { businessId: business.id, name: "Cloud Court — Bone", sku: "SM-CLC-BONE", category: "Sneakers", price: "61000.00", stockQuantity: 24, images: ["/assets/solemate-sneaker.webp"] },
      { businessId: business.id, name: "Transit Sock Pack", sku: "SM-TSP-003", category: "Accessories", price: "9500.00", stockQuantity: 2, images: ["/assets/solemate-sneaker.webp"] },
    ]);
    console.log("Created demo products.");
  }

  const [template] = await db.select().from(siteTemplates)
    .where(and(eq(siteTemplates.industrySlug, "footwear"), eq(siteTemplates.status, "published"))).limit(1);
  if (template) {
    const { builderConfig } = await resolveTemplateSelection(db, business.id, template.id);
    const base = defaultStorefrontConfig(business.name);
    const config = hydrateStorefrontConfig({
      ...base,
      templateId: template.id, templateVersion: builderConfig.templateVersion,
      templateSnapshot: builderConfig.snapshot, pages: builderConfig.pages, sections: builderConfig.sections,
      heroTitle: builderConfig.sampleContent.heroTitle || business.name,
      heroSubtitle: builderConfig.sampleContent.heroSubtitle || base.heroSubtitle,
      ctaLabel: builderConfig.sampleContent.ctaLabel || base.ctaLabel,
      primaryColor: builderConfig.designConfig.palette?.[0] || base.primaryColor,
      accentColor: builderConfig.designConfig.palette?.[2] || base.accentColor,
      fontFamily: builderConfig.designConfig.font,
      description: business.description ?? base.description,
    }, { businessName: business.name, industryName: "Footwear", industryGroup: "Commerce", description: business.description });
    await db.insert(storefrontSettings).values({ businessId: business.id, draftConfig: config, isPublished: false })
      .onConflictDoUpdate({ target: storefrontSettings.businessId, set: { draftConfig: config, updatedAt: new Date() } });
    await resetDraftPagesForTemplate(db, business.id, config, builderConfig.snapshot);
    console.log("Prepared website pages from", template.name);
  }
  console.log(`Login: ${email} / ${password}`);
  console.log(`Business slug: ${business.slug}`);
  process.exit(0);
}

main().catch(error => { console.error(error); process.exit(1); });
