import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { StorefrontPageRenderer } from "../client/src/components/storefront/StorefrontPageRenderer";
import type { MarketplaceTemplate } from "../client/src/components/template/types";
import type { StorefrontConfig } from "../drizzle/schema";
import {
  defaultPagesForTemplate, type SectionDefaultsContext, type StorefrontPageRecord,
} from "../shared/storefrontContent";
import {
  storefrontDesignFor, storefrontPagePlan, primaryContentSection,
} from "../shared/storefrontDesign";
import { DESIGN_RECIPES } from "../shared/templateDesign";
import { defaultStorefrontConfig, hydrateStorefrontConfig } from "./storefrontDefaults";
import { storefrontConfigSchema } from "./storefrontSchema";

const PALETTES = ["#1F1B16", "#EFE7DC", "#B4472E", "#FBF7F1"];

function templateFor(designKey: string, industrySlug = "fashion", industryGroup = "Commerce"): MarketplaceTemplate {
  return {
    id: `${industrySlug}-${designKey}`,
    industrySlug,
    industryName: "Shoes and footwear",
    industryGroup,
    industrySubcategories: ["Sneakers"],
    name: `Template ${designKey}`,
    description: "A footwear template.",
    style: "Editorial",
    layout: "Split",
    designKey,
    designConfig: {
      composition: "editorial",
      hero: "split",
      font: "serif",
      density: "balanced",
      palette: PALETTES,
      sections: ["Collections", "Craft", "Fit"],
      navigation: "minimal",
      cardStyle: "editorial",
      industryName: "Shoes and footwear",
      industryGroup,
      modules: ["products", "inventory"],
    },
    supportedPages: ["Home", "Shop", "About", "Contact"],
    supportedFeatures: ["products"],
    sampleContent: {
      heroTitle: "Shoes made for Lagos",
      heroSubtitle: "Everyday pairs, made well.",
      ctaLabel: "Shop the collection",
      categories: ["Sneakers", "Loafers", "Sandals"],
      products: ["Court sneaker", "Penny loafer"],
      sections: [{ title: "Collections", body: "New pairs every month." }],
    },
    access: "Free",
    minPlan: "FREE",
    featured: false,
    status: "published",
    version: 1,
    previewImage: "https://example.com/hero.jpg",
    sortOrder: 1,
  };
}

function contextFor(template: MarketplaceTemplate): SectionDefaultsContext {
  return {
    businessName: "SoleMate",
    industryName: template.industryName,
    industryGroup: template.industryGroup ?? "Commerce",
    modules: template.designConfig.modules,
    categories: template.sampleContent?.categories ?? [],
    design: storefrontDesignFor(template),
    heroTitle: template.sampleContent?.heroTitle,
    heroSubtitle: template.sampleContent?.heroSubtitle,
    ctaLabel: template.sampleContent?.ctaLabel,
    heroImageUrl: template.previewImage,
    phone: "0803 123 4567",
    email: "hello@solemate.test",
    address: "14 Adeola Odeku Street",
    city: "Lagos",
    state: "Lagos",
  };
}

function configFor(template: MarketplaceTemplate): StorefrontConfig {
  const base = defaultStorefrontConfig("SoleMate");
  return hydrateStorefrontConfig({
    ...base,
    templateId: template.id,
    templateVersion: template.version,
    templateSnapshot: {
      ...template,
      industryName: template.industryName,
      industryGroup: template.industryGroup,
      designConfig: template.designConfig,
      sampleContent: template.sampleContent!,
      previewConfig: { viewports: ["desktop"], demoMode: true, mobile: { width: 390, height: 844 }, tablet: { width: 768, height: 1024 } },
      industrySubcategories: template.industrySubcategories,
      supportedFeatures: template.supportedFeatures,
      previewImage: template.previewImage,
      minPlan: template.minPlan,
    },
    designRecipe: template.designKey,
  }, {
    businessName: "SoleMate", industryName: template.industryName, industryGroup: template.industryGroup ?? "Commerce",
  });
}

function pagesFor(template: MarketplaceTemplate): StorefrontPageRecord[] {
  return defaultPagesForTemplate({
    supportedPages: template.supportedPages ?? ["Home", "About", "Contact"],
    context: contextFor(template),
  }).map((page, index) => ({ ...page, id: index + 1, businessId: 1, createdAt: new Date(), updatedAt: new Date() }));
}

function renderStorefront(template: MarketplaceTemplate, config: StorefrontConfig = configFor(template)) {
  const pages = pagesFor(template);
  const home = pages.find(page => page.isHome)!;
  return renderToStaticMarkup(createElement(StorefrontPageRenderer, {
    template,
    config,
    pages,
    page: home,
    business: { name: "SoleMate", slug: "solemate", phone: "0803 123 4567", contactEmail: "hello@solemate.test" },
    products: [
      { id: 1, name: "Court sneaker", category: "Sneakers", price: "45000", images: ["https://example.com/p1.jpg"] },
      { id: 2, name: "Penny loafer", category: "Loafers", price: "62000", images: ["https://example.com/p2.jpg"] },
    ],
  }));
}

describe("template identity survives template selection and page generation", () => {
  it("keeps every design recipe structurally distinct inside one industry", () => {
    const signatures = new Set<string>();
    for (const key of Object.keys(DESIGN_RECIPES)) {
      signatures.add(storefrontDesignFor({ designKey: key, industrySlug: "fashion", industryGroup: "Commerce" }).signature);
    }
    expect(Object.keys(DESIGN_RECIPES)).toHaveLength(20);
    expect(signatures.size).toBe(20);
  });

  it("keeps art direction families structurally distinct for a service industry", () => {
    const signatures = new Set<string>();
    for (const key of Object.keys(DESIGN_RECIPES)) {
      signatures.add(storefrontDesignFor({ designKey: key, industrySlug: "dentistry", industryGroup: "Services" }).signature);
    }
    expect(signatures.size).toBe(20);
  });

  it("plans industry-appropriate sections instead of one generic e-commerce page", () => {
    const clinic = storefrontDesignFor({ designKey: "alt-team-practice", industrySlug: "dentistry", industryGroup: "Services" });
    const shop = storefrontDesignFor({ designKey: "catalogue-first", industrySlug: "fashion", industryGroup: "Commerce" });
    const restaurant = storefrontDesignFor({ designKey: "alt-service-menu", industrySlug: "restaurant", industryGroup: "Food & hospitality" });
    const agency = storefrontDesignFor({ designKey: "alt-property-finder", industrySlug: "real-estate", industryGroup: "Property & mobility" });

    expect(primaryContentSection(clinic)).toBe("services");
    expect(primaryContentSection(shop)).toBe("productGrid");
    expect(primaryContentSection(restaurant)).toBe("menu");
    expect(primaryContentSection(agency)).toBe("properties");

    expect(storefrontPagePlan("home", clinic, "Services")).toContain("services");
    expect(storefrontPagePlan("home", clinic, "Services")).not.toContain("productGrid");
    expect(storefrontPagePlan("home", shop, "Commerce")).toContain("productGrid");
    expect(storefrontPagePlan("home", restaurant, "Food & hospitality")).toContain("menu");
  });

  it("carries the recipe hero, card treatment and signature section into generated pages", () => {
    const template = templateFor("lookbook");
    const design = storefrontDesignFor(template);
    const home = pagesFor(template).find(page => page.isHome)!;
    const hero = home.sections.find(section => section.type === "hero")!;
    expect(hero.variant).toBe(design.heroLayout);
    const primary = home.sections.find(section => section.type === primaryContentSection(design));
    expect(primary?.variant).toBe(design.cardLayout);
    expect(primary?.content.title).toBe(design.signatureSection);
  });

  it("seeds theme, navigation and footer chrome from the selected template", () => {
    const template = templateFor("street-culture");
    const config = configFor(template);
    const design = storefrontDesignFor(template);
    expect(config.theme?.paperColor).toBe(PALETTES[3]);
    expect(config.theme?.inkColor).toBe(PALETTES[0]);
    expect(config.theme?.accentColor).toBe(PALETTES[2]);
    expect(config.header?.style).toBeDefined();
    expect(config.footer?.style).toBeDefined();
    expect(config.theme?.sectionSpacing).toBe(design.density === "airy" ? 2 : design.density === "dense" ? 0 : 1);
  });

  it("renders the selected recipe structure in the website builder canvas", () => {
    for (const key of ["editorial-luxe", "lookbook", "alt-service-menu", "alt-property-finder", "alt-team-practice"]) {
      const template = templateFor(key);
      const design = storefrontDesignFor(template);
      const html = renderStorefront(template);
      expect(html).toContain(`data-recipe="${design.key}"`);
      expect(html).toContain(`data-design-key="${key}"`);
      expect(html).toContain(`data-hero-layout="${design.heroLayout}"`);
      expect(html).toContain(`data-card-layout="${design.cardLayout}"`);
      expect(html).toContain(`sf-hero-${design.heroLayout}`);
      expect(html).toContain(`sf-cards-${design.cardLayout}`);
    }
  });

  it("keeps the recipe after a save and revision round-trip", () => {
    const template = templateFor("alt-service-menu", "restaurant", "Food & hospitality");
    const config = configFor(template);
    const parsed = storefrontConfigSchema.parse(JSON.parse(JSON.stringify(config)));
    expect(parsed.templateSnapshot?.designKey).toBe("alt-service-menu");
    const before = renderStorefront(template, config);
    const after = renderStorefront(template, parsed);
    const signature = (html: string) => html.match(/data-design-signature="([^"]+)"/)?.[1]
      ?.replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
    expect(signature(after)).toBe(signature(before));
    expect(signature(after)).toBe(storefrontDesignFor(template).signature);
  });

  it("lets merchant customisation change the design without replacing it", () => {
    const template = templateFor("lookbook");
    const config = configFor(template);
    const customised: StorefrontConfig = {
      ...config,
      theme: { ...config.theme!, accentColor: "#123456" },
      header: { ...config.header!, style: "centered" },
    };
    const html = renderStorefront(template, customised);
    expect(html).toContain("--sf-accent:#123456");
    expect(html).toContain("sf-header-centered");
    expect(html).toContain(`data-design-key="lookbook"`);
    expect(html).toContain(`data-recipe="${storefrontDesignFor(template).key}"`);
  });
});
