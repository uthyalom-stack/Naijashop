import { beforeEach, describe, expect, it } from "vitest";
import {
  defaultPagesForTemplate, defaultSection, defaultStorefrontDocument, sanitizeCustomCss, sectionContentSchema, sectionLibraryFor, sectionSchema, slugifyPage,
  type SectionDefaultsContext, type StorefrontPageRecord,
} from "../shared/storefrontContent";
import { storefrontConfigSchema, storefrontPagesInputSchema } from "./storefrontSchema";
import { createStorefrontPreviewToken, verifyStorefrontPreviewToken } from "./storefrontRouter";

const context: SectionDefaultsContext = {
  businessName: "SoleMate",
  industryName: "Shoes and footwear",
  industryGroup: "fashion",
  modules: ["products", "inventory"],
  categories: ["Sneakers", "Loafers", "Accessories"],
  heroTitle: "SoleMate",
  heroSubtitle: "Everyday shoes, made well.",
  ctaLabel: "Shop now",
  heroImageUrl: "https://example.com/hero.jpg",
  phone: "0803 123 4567",
  email: "hello@solemate.test",
  address: "14 Adeola Odeku Street",
  city: "Lagos",
  state: "Lagos",
};

const page = (overrides: Partial<StorefrontPageRecord> = {}): StorefrontPageRecord => ({
  id: 1, businessId: 1, slug: "home", title: "Home", navLabel: "Home", kind: "home",
  visible: true, seoTitle: "Home", seoDescription: "", sortOrder: 0, isHome: true,
  sections: [defaultSection("hero", context)],
  ...overrides,
});

describe("storefront page helpers", () => {
  it("creates a homepage and the requested inner pages", () => {
    const pages = defaultPagesForTemplate({ supportedPages: ["Home", "About", "Contact"], context });
    expect(pages.map(item => item.slug)).toEqual(["home", "about", "contact"]);
    expect(pages.filter(item => item.isHome)).toHaveLength(1);
    expect(pages.every(item => item.sections.length > 0)).toBe(true);
  });

  it("slugifies page titles without leaving punctuation", () => {
    expect(slugifyPage("Our Services & Pricing!")).toBe("our-services-pricing");
    expect(slugifyPage("  FAQ  ")).toBe("faq");
  });

  it("keeps product sections out of a service-only industry library", () => {
    const library = sectionLibraryFor({ industryGroup: "beauty", modules: ["services", "bookings"] });
    expect(library.some(item => item.type === "services")).toBe(true);
    expect(library.some(item => item.type === "booking")).toBe(true);
    expect(library.some(item => item.type === "productGrid")).toBe(false);
  });

  it("builds service defaults from the business categories and contact details", () => {
    const section = defaultSection("services", context);
    expect(section.content.items?.map(item => item.title)).toEqual(["Sneakers", "Loafers", "Accessories"]);
    expect(section.content.ctaHref).toBe("/booking");
    expect(defaultSection("contact", context).content.email).toBe("hello@solemate.test");
  });

  it("defaults new sections to visible on every device", () => {
    const section = defaultSection("hero", context);
    expect(section.hideOnDesktop).toBe(false);
    expect(section.hideOnMobile).toBe(false);
  });

  it("offers best sellers, new arrivals and promotional sections to commerce businesses", () => {
    const labels = sectionLibraryFor({ industryGroup: "Commerce", modules: ["Products"] }).map(item => item.label);
    expect(labels).toEqual(expect.arrayContaining(["Best sellers", "New arrivals", "Promotional banner"]));
  });
  it("validates merchandising product sources", () => {
    expect(sectionContentSchema.parse({ source: "bestSellers" }).source).toBe("bestSellers");
    expect(sectionContentSchema.parse({ source: "newArrivals" }).source).toBe("newArrivals");
    expect(sectionContentSchema.safeParse({ source: "madeUp" }).success).toBe(false);
  });
  it("fills device visibility defaults for stored sections", () => {
    const parsed = sectionSchema.parse({ id: "hero-1", type: "hero" });
    expect(parsed.hideOnDesktop).toBe(false);
    expect(parsed.hideOnMobile).toBe(false);
  });
  it("uses the business details in the hero instead of placeholder copy", () => {
    const hero = defaultSection("hero", context);
    expect(hero.content.title).toBe("SoleMate");
    expect(hero.content.eyebrow).toBe("SHOES AND FOOTWEAR / WELCOME");
    expect(hero.content.images).toEqual(["https://example.com/hero.jpg"]);
  });
});

describe("custom CSS safety", () => {
  it("removes imports, style breakouts and script protocols", () => {
    const css = sanitizeCustomCss('@import url("https://evil.test/x.css"); .sf-root{color:red}</style><script>alert(1)</script> a{background:url(javascript:alert(1))}');
    expect(css).not.toContain("@import");
    expect(css).not.toContain("</style>");
    expect(css).not.toContain("<script>");
    expect(css).not.toContain("javascript:");
    expect(css).toContain(".sf-root{color:red}");
  });

  it("caps custom CSS length", () => {
    expect(sanitizeCustomCss("a".repeat(30000))).toHaveLength(20000);
  });
});

describe("storefront validation", () => {
  it("rejects duplicate page slugs", () => {
    const result = storefrontPagesInputSchema.safeParse([page(), page({ id: 2, title: "Shop", slug: "home", kind: "shop", isHome: false })]);
    expect(result.success).toBe(false);
  });

  it("requires exactly one home page", () => {
    const noHome = storefrontPagesInputSchema.safeParse([page({ kind: "about", isHome: false, slug: "about" })]);
    expect(noHome.success).toBe(false);
    const twoHomes = storefrontPagesInputSchema.safeParse([page(), page({ id: 2, slug: "home-2" })]);
    expect(twoHomes.success).toBe(false);
  });

  it("accepts a complete website configuration with theme, SEO and domain settings", () => {
    const document = defaultStorefrontDocument({
      businessName: "SoleMate", industryName: "Shoes and footwear", industryGroup: "fashion",
      primaryColor: "#211F1B", accentColor: "#A88A6A", fontFamily: "serif",
      announcement: "Welcome", description: "Everyday shoes.", heroImageUrl: "https://example.com/hero.jpg",
    });
    const config = {
      ...document,
      description: "Everyday shoes for Lagos.",
      heroTitle: "SoleMate",
      heroSubtitle: "Everyday shoes, made well.",
      announcement: "Welcome to our store",
      primaryColor: "#211F1B",
      accentColor: "#A88A6A",
      heroImageUrl: "https://example.com/hero.jpg",
      logoUrl: null,
      aboutTitle: "About SoleMate",
      aboutBody: "A footwear business in Lagos.",
    };
    expect(storefrontConfigSchema.safeParse(config).success).toBe(true);
  });

  it("rejects unsafe custom domain values", () => {
    const document = defaultStorefrontDocument({
      businessName: "SoleMate", industryName: "Shoes and footwear", industryGroup: "fashion",
      primaryColor: "#211F1B", accentColor: "#A88A6A", fontFamily: "serif",
      announcement: "Welcome", description: "Everyday shoes.",
    });
    const config = {
      ...document,
      description: "Everyday shoes.", heroTitle: "SoleMate", heroSubtitle: "Shoes.",
      announcement: "Welcome", primaryColor: "#211F1B", accentColor: "#A88A6A",
      heroImageUrl: null, logoUrl: null, aboutTitle: "About", aboutBody: "Body",
      domain: { ...document.domain, customDomain: "evil.example.com/../admin" },
    };
    expect(storefrontConfigSchema.safeParse(config).success).toBe(false);
  });
});

describe("storefront preview tokens", () => {
  beforeEach(() => { process.env.SESSION_SECRET = "test-session-secret-with-enough-length-123"; });

  it("verifies a signed preview token for the correct business", () => {
    const { token } = createStorefrontPreviewToken(42);
    expect(verifyStorefrontPreviewToken(token)).toBe(42);
  });

  it("rejects a tampered business id", () => {
    const { token } = createStorefrontPreviewToken(42);
    const tampered = token.replace(/^42\./, "43.");
    expect(verifyStorefrontPreviewToken(tampered)).toBeNull();
  });

  it("rejects an expired token", () => {
    const { token } = createStorefrontPreviewToken(42, -1_000);
    expect(verifyStorefrontPreviewToken(token)).toBeNull();
  });

  it("rejects malformed tokens", () => {
    expect(verifyStorefrontPreviewToken(undefined)).toBeNull();
    expect(verifyStorefrontPreviewToken("42")).toBeNull();
    expect(verifyStorefrontPreviewToken("abc.123.signature")).toBeNull();
  });
});
