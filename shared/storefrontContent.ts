import { z } from "zod";
import {
  primaryContentSection, sectionVariantFor, storefrontPagePlan, type StorefrontDesign,
} from "./storefrontDesign";

export const STOREFRONT_SECTION_TYPES = [
  "hero",
  "richText",
  "imageText",
  "gallery",
  "productGrid",
  "categoryGrid",
  "testimonials",
  "reviews",
  "services",
  "pricing",
  "faq",
  "team",
  "menu",
  "properties",
  "portfolio",
  "booking",
  "contact",
  "map",
  "newsletter",
  "trust",
  "delivery",
  "stats",
  "cta",
  "logoStrip",
] as const;

export type StorefrontSectionType = (typeof STOREFRONT_SECTION_TYPES)[number];

export const STOREFRONT_PAGE_KINDS = [
  "home",
  "about",
  "shop",
  "services",
  "booking",
  "contact",
  "faq",
  "policy",
  "work",
  "listings",
  "menu",
  "gallery",
  "custom",
] as const;

export type StorefrontPageKind = (typeof STOREFRONT_PAGE_KINDS)[number];

export const SECTION_BACKGROUNDS = ["paper", "soft", "ink", "accent", "image"] as const;
export const SECTION_SPACINGS = ["compact", "normal", "airy"] as const;
export const STOREFRONT_FONTS = ["serif", "sans", "display"] as const;

export type StorefrontSectionItem = {
  title: string;
  subtitle?: string;
  body?: string;
  price?: string;
  image?: string;
  meta?: string;
};

export type StorefrontSectionContent = {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  align?: "left" | "center";
  columns?: 2 | 3 | 4;
  images?: string[];
  items?: StorefrontSectionItem[];
  stats?: Array<{ value: string; label: string }>;
  source?: "featured" | "category" | "all" | "bestSellers" | "newArrivals";
  category?: string;
  limit?: number;
  phone?: string;
  email?: string;
  address?: string;
  mapQuery?: string;
  layout?: string;
};

export type StorefrontSection = {
  id: string;
  type: StorefrontSectionType;
  variant: string;
  visible: boolean;
  hideOnDesktop?: boolean;
  hideOnMobile?: boolean;
  background: (typeof SECTION_BACKGROUNDS)[number];
  backgroundImage: string | null;
  spacing: (typeof SECTION_SPACINGS)[number];
  content: StorefrontSectionContent;
};

export type StorefrontPageRecord = {
  id: number;
  businessId: number;
  slug: string;
  title: string;
  navLabel: string;
  kind: StorefrontPageKind;
  sortOrder: number;
  visible: boolean;
  isHome: boolean;
  seoTitle: string;
  seoDescription: string;
  sections: StorefrontSection[];
  createdAt?: string | Date;
  updatedAt?: string | Date;
};

export type StorefrontTheme = {
  paperColor: string;
  inkColor: string;
  softColor: string;
  accentColor: string;
  primaryColor: string;
  fontFamily: (typeof STOREFRONT_FONTS)[number];
  headingFont: (typeof STOREFRONT_FONTS)[number];
  baseFontSize: number;
  headingScale: number;
  radius: number;
  buttonStyle: "solid" | "outline" | "pill" | "sharp";
  containerWidth: number;
  sectionSpacing: number;
  customCss?: string;
};

export type StorefrontHeader = {
  style: "minimal" | "centered" | "split" | "utility" | "overlay";
  sticky: boolean;
  announcement: string;
  announcementHref: string;
  showAnnouncement: boolean;
  showSearch: boolean;
  ctaLabel: string;
  ctaHref: string;
  logoUrl: string | null;
  logoText: string;
};

export type StorefrontFooter = {
  style: "editorial" | "columns" | "compact" | "statement";
  note: string;
  columns: Array<{ title: string; links: Array<{ label: string; href: string }> }>;
  social: Array<{ label: string; href: string }>;
};

export type StorefrontSeo = {
  title: string;
  description: string;
  ogImage: string | null;
  favicon: string | null;
  robots: string;
  canonical: string;
  sitemapEnabled: boolean;
  structuredData: boolean;
  analyticsProvider: "none" | "plausible" | "ga4";
  analyticsId: string;
  notFoundTitle: string;
  notFoundBody: string;
};

export type StorefrontDomain = {
  subdomain: string;
  customDomain: string;
  verificationToken: string;
  status: "none" | "pending" | "verified" | "failed";
  verifiedAt: string | null;
};

export type StorefrontDocument = {
  theme: StorefrontTheme;
  header: StorefrontHeader;
  footer: StorefrontFooter;
  seo: StorefrontSeo;
  domain: StorefrontDomain;
};

export const SECTION_LIBRARY: Array<{
  type: StorefrontSectionType;
  label: string;
  description: string;
  groups?: string[];
  modules?: string[];
  content?: Partial<StorefrontSectionContent>;
}> = [
  { type: "hero", label: "Hero banner", description: "A strong opening statement with headline, copy, call to action and image." },
  { type: "richText", label: "Story / rich text", description: "A focused block of editorial copy with optional call to action." },
  { type: "imageText", label: "Image and text", description: "Pair a photograph with a story, service or product detail." },
  { type: "gallery", label: "Image gallery", description: "A curated grid of images for lookbooks, spaces or work." },
  { type: "productGrid", label: "Featured products", description: "Pull live products from the catalogue into a shoppable grid.", groups: ["Commerce"], modules: ["Products"] },
  { type: "productGrid", label: "Best sellers", description: "Rank products by paid sales so customers see what is working.", groups: ["Commerce"], modules: ["Products"], content: { eyebrow: "CUSTOMER FAVOURITES", title: "Best sellers", source: "bestSellers", limit: 6, ctaLabel: "View all", ctaHref: "/shop" } },
  { type: "productGrid", label: "New arrivals", description: "Show the newest products first, ready for a launch or drop.", groups: ["Commerce"], modules: ["Products"], content: { eyebrow: "JUST IN", title: "New arrivals", source: "newArrivals", limit: 6, ctaLabel: "View all", ctaHref: "/shop" } },
  { type: "categoryGrid", label: "Product categories", description: "Guide customers through the catalogue by category.", groups: ["Commerce"], modules: ["Products", "Collections"] },
  { type: "services", label: "Services", description: "Present services, durations and prices with a booking action.", modules: ["Services", "Appointments", "Bookings"] },
  { type: "pricing", label: "Pricing table", description: "Compare packages, inclusions and prices clearly." },
  { type: "menu", label: "Menu", description: "A food or drinks menu organised by category and price.", groups: ["Food & hospitality"], modules: ["Menu"] },
  { type: "properties", label: "Property listings", description: "Show listings with price, location and key specifications.", groups: ["Property & mobility"], modules: ["Properties", "Listings"] },
  { type: "portfolio", label: "Portfolio", description: "A visual selection of projects, work or case studies." },
  { type: "booking", label: "Appointment booking", description: "Invite customers to request a time with your business.", modules: ["Appointments", "Bookings", "Reservations"] },
  { type: "testimonials", label: "Testimonials", description: "Customer quotes that build confidence." },
  { type: "reviews", label: "Customer reviews", description: "Ratings and review excerpts from customers." },
  { type: "team", label: "Team members", description: "Introduce the people behind the business." },
  { type: "stats", label: "Numbers and proof", description: "A compact band of business facts and achievements." },
  { type: "trust", label: "Trust and certification", description: "Certifications, guarantees and credibility markers." },
  { type: "delivery", label: "Delivery and returns", description: "Explain fulfilment, delivery areas and returns." },
  { type: "faq", label: "FAQ", description: "Answer common customer questions." },
  { type: "contact", label: "Contact form", description: "Collect enquiries with name, contact details and message." },
  { type: "map", label: "Location map", description: "Show where to find the business and how to get there." },
  { type: "newsletter", label: "Newsletter signup", description: "Collect email interest for future updates." },
  { type: "logoStrip", label: "Brand strip", description: "A quiet band of partner, press or payment logos." },
  { type: "cta", label: "Call to action", description: "Close a page with a clear next step." },
  { type: "cta", label: "Promotional banner", description: "Announce a sale, launch or seasonal offer with a focused action.", content: { eyebrow: "LIMITED TIME", title: "A promotion worth opening the door for", body: "Add the offer details, dates and the action customers should take.", ctaLabel: "Shop the offer", ctaHref: "/shop" } },
];

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a six-digit hex colour.");

const sectionItemSchema = z.object({
  title: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(200).optional(),
  body: z.string().trim().max(1200).optional(),
  price: z.string().trim().max(60).optional(),
  image: z.string().trim().max(2048).optional(),
  meta: z.string().trim().max(200).optional(),
});

export const sectionContentSchema = z.object({
  eyebrow: z.string().trim().max(80).optional(),
  title: z.string().trim().max(180).optional(),
  subtitle: z.string().trim().max(400).optional(),
  body: z.string().trim().max(3000).optional(),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaHref: z.string().trim().max(500).optional(),
  secondaryCtaLabel: z.string().trim().max(60).optional(),
  secondaryCtaHref: z.string().trim().max(500).optional(),
  align: z.enum(["left", "center"]).optional(),
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
  images: z.array(z.string().trim().max(2048)).max(12).optional(),
  items: z.array(sectionItemSchema).max(30).optional(),
  stats: z.array(z.object({ value: z.string().trim().min(1).max(40), label: z.string().trim().min(1).max(80) })).max(6).optional(),
  source: z.enum(["featured", "category", "all", "bestSellers", "newArrivals"]).optional(),
  category: z.string().trim().max(120).optional(),
  limit: z.number().int().min(1).max(24).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().max(320).optional(),
  address: z.string().trim().max(400).optional(),
  mapQuery: z.string().trim().max(300).optional(),
  layout: z.string().trim().max(40).optional(),
});

export const sectionSchema = z.object({
  id: z.string().trim().min(1).max(64).regex(/^[a-zA-Z0-9_-]+$/, "Section ids may contain letters, numbers, dashes and underscores."),
  type: z.enum(STOREFRONT_SECTION_TYPES),
  variant: z.string().trim().min(1).max(40).default("default"),
  visible: z.boolean().default(true),
  hideOnDesktop: z.boolean().default(false),
  hideOnMobile: z.boolean().default(false),
  background: z.enum(SECTION_BACKGROUNDS).default("paper"),
  backgroundImage: z.string().trim().max(2048).nullable().default(null),
  spacing: z.enum(SECTION_SPACINGS).default("normal"),
  content: sectionContentSchema.default({}),
});

export const pageSlugSchema = z.string().trim().min(1).max(60).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes.");

export const storefrontPageInputSchema = z.object({
  slug: pageSlugSchema,
  title: z.string().trim().min(1).max(120),
  navLabel: z.string().trim().min(1).max(40),
  kind: z.enum(STOREFRONT_PAGE_KINDS).default("custom"),
  visible: z.boolean().default(true),
  seoTitle: z.string().trim().max(120).default(""),
  seoDescription: z.string().trim().max(320).default(""),
  sections: z.array(sectionSchema).max(40).default([]),
});

export const themeSchema = z.object({
  paperColor: hexColor,
  inkColor: hexColor,
  softColor: hexColor,
  accentColor: hexColor,
  primaryColor: hexColor,
  fontFamily: z.enum(STOREFRONT_FONTS),
  headingFont: z.enum(STOREFRONT_FONTS),
  baseFontSize: z.number().int().min(14).max(22),
  headingScale: z.number().min(0.9).max(1.5),
  radius: z.number().int().min(0).max(32),
  buttonStyle: z.enum(["solid", "outline", "pill", "sharp"]),
  containerWidth: z.number().int().min(960).max(1440),
  sectionSpacing: z.number().int().min(0).max(3),
  customCss: z.string().max(20000).default(""),
});

export const headerSchema = z.object({
  style: z.enum(["minimal", "centered", "split", "utility", "overlay"]),
  sticky: z.boolean(),
  announcement: z.string().trim().max(180),
  announcementHref: z.string().trim().max(500),
  showAnnouncement: z.boolean(),
  showSearch: z.boolean(),
  ctaLabel: z.string().trim().max(60),
  ctaHref: z.string().trim().max(500),
  logoUrl: z.string().trim().max(2048).nullable(),
  logoText: z.string().trim().max(60),
});

export const footerSchema = z.object({
  style: z.enum(["editorial", "columns", "compact", "statement"]),
  note: z.string().trim().max(300),
  columns: z.array(z.object({
    title: z.string().trim().min(1).max(60),
    links: z.array(z.object({ label: z.string().trim().min(1).max(60), href: z.string().trim().max(500) })).max(8),
  })).max(4),
  social: z.array(z.object({ label: z.string().trim().min(1).max(40), href: z.string().trim().max(500) })).max(6),
});

export const seoSchema = z.object({
  title: z.string().trim().max(120),
  description: z.string().trim().max(320),
  ogImage: z.string().trim().max(2048).nullable(),
  favicon: z.string().trim().max(2048).nullable(),
  robots: z.string().trim().max(200),
  canonical: z.string().trim().max(500),
  sitemapEnabled: z.boolean(),
  structuredData: z.boolean(),
  analyticsProvider: z.enum(["none", "plausible", "ga4"]).default("none"),
  analyticsId: z.string().trim().max(120).default(""),
  notFoundTitle: z.string().trim().max(120).default("Page not found"),
  notFoundBody: z.string().trim().max(400).default("The page you are looking for may have moved or no longer exists."),
});

export const domainSchema = z.object({
  subdomain: z.string().trim().max(60).regex(/^[a-z0-9-]*$/, "Use lowercase letters, numbers and dashes."),
  customDomain: z.string().trim().max(180).regex(/^[a-z0-9.-]*$/, "Use a lowercase domain name."),
  verificationToken: z.string().trim().max(120),
  status: z.enum(["none", "pending", "verified", "failed"]),
  verifiedAt: z.string().trim().max(40).nullable(),
});

export const storefrontDocumentSchema = z.object({
  theme: themeSchema,
  header: headerSchema,
  footer: footerSchema,
  seo: seoSchema,
  domain: domainSchema,
});

export function sanitizeCustomCss(value: string): string {
  return value
    .replace(/<\/?style[^>]*>/gi, "")
    .replace(/@import[^;]+;/gi, "")
    .replace(/expression\s*\(/gi, "")
    .replace(/javascript\s*:/gi, "")
    .replace(/behavior\s*:/gi, "")
    .replace(/-moz-binding\s*:/gi, "")
    .replace(/url\s*\(\s*['"]?\s*(?:javascript|vbscript|data:text\/html)[^)]*\)/gi, "")
    .replace(/[<>]/g, "")
    .slice(0, 20000);
}

export function slugifyPage(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "page";
}

export function newSectionId(prefix = "section"): string {
  const random = typeof globalThis.crypto?.randomUUID === "function"
    ? globalThis.crypto.randomUUID().replace(/-/g, "").slice(0, 10)
    : Math.random().toString(36).slice(2, 12);
  return `${prefix}-${random}`;
}

export function pageKindFromName(name: string): StorefrontPageKind {
  const value = name.toLowerCase();
  if (value.includes("home")) return "home";
  if (value.includes("about") || value.includes("story")) return "about";
  if (value.includes("shop") || value.includes("catalog") || value.includes("collection")) return "shop";
  if (value.includes("service")) return "services";
  if (value.includes("booking") || value.includes("appointment") || value.includes("reserv")) return "booking";
  if (value.includes("contact")) return "contact";
  if (value.includes("faq") || value.includes("question")) return "faq";
  if (value.includes("polic") || value.includes("terms") || value.includes("privacy")) return "policy";
  if (value.includes("work") || value.includes("portfolio") || value.includes("project")) return "work";
  if (value.includes("listing") || value.includes("propert")) return "listings";
  if (value.includes("menu")) return "menu";
  if (value.includes("gallery") || value.includes("lookbook")) return "gallery";
  return "custom";
}

export function sectionLibraryFor(input: { industryGroup?: string | null; modules?: string[] }): typeof SECTION_LIBRARY {
  const group = (input.industryGroup ?? "").toLowerCase();
  const modules = new Set((input.modules ?? []).map(module => module.toLowerCase()));
  return SECTION_LIBRARY.filter(item => {
    if (item.groups?.length && !item.groups.some(value => value.toLowerCase() === group)) return false;
    if (item.modules?.length && !item.modules.some(module => modules.has(module.toLowerCase()))) {
      return !["productGrid", "categoryGrid", "menu", "properties", "services", "booking"].includes(item.type);
    }
    return true;
  });
}

export type SectionDefaultsContext = {
  businessName: string;
  industryName: string;
  industryGroup: string;
  modules: string[];
  categories: string[];
  design?: StorefrontDesign | null;
  heroTitle?: string;
  heroSubtitle?: string;
  ctaLabel?: string;
  heroImageUrl?: string | null;
  logoUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
};

function itemsFromCategories(ctx: SectionDefaultsContext, kind: "category" | "service" | "menu" | "listing" | "portfolio" = "category"): StorefrontSectionItem[] {
  const labels = ctx.categories.length ? ctx.categories : ctx.modules.length ? ctx.modules : ["Featured", "New arrivals", "Popular"];
  return labels.slice(0, 6).map((label, index) => ({
    title: label,
    subtitle: kind === "category" ? `Explore ${label.toLowerCase()}` : kind === "service" ? "Clear scope and a defined next step" : undefined,
    price: kind === "menu" ? ["From ₦8,500", "From ₦12,000", "Ask for today's price"][index % 3] : undefined,
    meta: kind === "listing" ? ["For sale", "For rent", "New listing"][index % 3] : undefined,
  }));
}

export function defaultSection(type: StorefrontSectionType, ctx: SectionDefaultsContext, id = newSectionId(type)): StorefrontSection {
  const base = {
    id,
    type,
    variant: "default",
    visible: true,
    hideOnDesktop: false,
    hideOnMobile: false,
    background: "paper" as const,
    backgroundImage: null,
    spacing: "normal" as const,
  };
  const location = [ctx.address, ctx.city, ctx.state].filter(Boolean).join(", ");
  const content: StorefrontSectionContent = (() => {
    switch (type) {
      case "hero":
        return {
          eyebrow: `${ctx.industryName.toUpperCase()} / WELCOME`,
          title: ctx.heroTitle || ctx.businessName,
          subtitle: ctx.heroSubtitle || `Discover ${ctx.industryName.toLowerCase()} from ${ctx.businessName}.`,
          ctaLabel: ctx.ctaLabel || "Explore",
          ctaHref: "/",
          secondaryCtaLabel: "Contact us",
          secondaryCtaHref: "/contact",
          align: "left",
          images: ctx.heroImageUrl ? [ctx.heroImageUrl] : [],
          layout: "split",
        };
      case "richText":
        return {
          eyebrow: "OUR STORY",
          title: `About ${ctx.businessName}`,
          body: `${ctx.businessName} is a ${ctx.industryName.toLowerCase()} business built around care, quality and a clear standard of service.`,
          ctaLabel: "Read more",
          ctaHref: "/about",
        };
      case "imageText":
        return {
          eyebrow: "THE DETAIL",
          title: "Thoughtful work, clearly presented",
          body: "Use this section to explain what makes the business different, how it works and what customers can expect.",
          images: ctx.heroImageUrl ? [ctx.heroImageUrl] : [],
          ctaLabel: "Find out more",
          ctaHref: "/about",
        };
      case "gallery":
        return {
          eyebrow: "GALLERY",
          title: "A closer look",
          images: ctx.heroImageUrl ? [ctx.heroImageUrl] : [],
          columns: 3,
        };
      case "productGrid":
        return { eyebrow: "THE COLLECTION", title: "Featured products", body: "Live products from the catalogue.", source: "featured", limit: 6, ctaLabel: "View all", ctaHref: "/shop" };
      case "categoryGrid":
        return { eyebrow: "SHOP BY CATEGORY", title: "Find what you need", items: itemsFromCategories(ctx), columns: 3 };
      case "services":
        return { eyebrow: "SERVICES", title: "What we offer", items: itemsFromCategories(ctx, "service"), ctaLabel: "Book a time", ctaHref: "/booking" };
      case "pricing":
        return { eyebrow: "PACKAGES", title: "Clear pricing", items: [{ title: "Essential", price: "₦25,000", body: "The core service, delivered with care." }, { title: "Signature", price: "₦55,000", body: "The full experience with added detail." }, { title: "Bespoke", price: "Request a quote", body: "A package shaped around your needs." }] };
      case "menu":
        return { eyebrow: "ON THE MENU", title: "Today's selection", items: itemsFromCategories(ctx, "menu"), ctaLabel: "Order now", ctaHref: "/contact" };
      case "properties":
        return { eyebrow: "AVAILABLE NOW", title: "Property listings", items: itemsFromCategories(ctx, "listing"), ctaLabel: "Request a viewing", ctaHref: "/contact" };
      case "portfolio":
        return { eyebrow: "SELECTED WORK", title: "Recent projects", items: itemsFromCategories(ctx, "portfolio"), columns: 3 };
      case "booking":
        return { eyebrow: "BOOK A TIME", title: "Request an appointment", body: "Choose a service and share your preferred time. The business will confirm your booking.", ctaLabel: "Start a booking", ctaHref: "/booking" };
      case "testimonials":
        return { eyebrow: "IN THEIR WORDS", title: "What customers say", items: [{ title: "Ada N.", body: "A thoughtful experience from start to finish. I would happily come back.", meta: "Verified customer" }, { title: "Chinedu O.", body: "Clear communication, careful work and a result I am proud of.", meta: "Repeat customer" }, { title: "Tola A.", body: "Exactly what I needed, delivered with real attention to detail.", meta: "Verified customer" }] };
      case "reviews":
        return { eyebrow: "CUSTOMER REVIEWS", title: "Rated by the people we serve", stats: [{ value: "4.9/5", label: "Average rating" }, { value: "200+", label: "Verified reviews" }, { value: "96%", label: "Would recommend" }] };
      case "team":
        return { eyebrow: "THE PEOPLE", title: "Meet the team", items: [{ title: "Founder", subtitle: "Strategy and service", body: "The person behind the standard." }, { title: "Operations", subtitle: "Delivery and care", body: "Keeping every detail on track." }, { title: "Customer care", subtitle: "Questions and support", body: "The first voice you hear from us." }], columns: 3 };
      case "stats":
        return { stats: [{ value: "10+", label: "Years of experience" }, { value: "2,000+", label: "Customers served" }, { value: "4.9/5", label: "Customer rating" }] };
      case "trust":
        return { eyebrow: "TRUST", title: "A standard you can rely on", items: [{ title: "Registered business", body: "A verified Nigerian business." }, { title: "Secure payments", body: "Payments are processed through trusted providers." }, { title: "Clear policies", body: "Delivery, returns and support are explained upfront." }], columns: 3 };
      case "delivery":
        return { eyebrow: "FULFILMENT", title: "Delivery and returns", body: "We confirm delivery details and timing with every order. Contact us if you need help with a return or exchange.", items: [{ title: "Delivery", body: "Local delivery is arranged directly with the business." }, { title: "Returns", body: "Returns are accepted within the stated policy window." }] };
      case "faq":
        return { eyebrow: "QUESTIONS", title: "Frequently asked", items: [{ title: "How do I place an order?", body: "Browse the catalogue, choose your items and complete the order form." }, { title: "How long does delivery take?", body: "Delivery timing is confirmed by the business after the order is placed." }, { title: "Can I ask for something custom?", body: "Yes. Send an enquiry with the details and the business will respond." }] };
      case "contact":
        return { eyebrow: "CONTACT", title: "Send an enquiry", body: "Tell us what you need and the business will get back to you.", phone: ctx.phone ?? undefined, email: ctx.email ?? undefined, address: location || undefined, ctaLabel: "Send enquiry" };
      case "map":
        return { eyebrow: "FIND US", title: "Location", address: location || undefined, mapQuery: location || undefined };
      case "newsletter":
        return { eyebrow: "STAY IN TOUCH", title: "Join the list", body: "Be the first to hear about new products, services and offers.", ctaLabel: "Join the list" };
      case "logoStrip":
        return { eyebrow: "TRUSTED BY", items: [{ title: "Partner one" }, { title: "Partner two" }, { title: "Partner three" }, { title: "Partner four" }] };
      case "cta":
      default:
        return { eyebrow: "THE NEXT STEP", title: "Ready to get started?", body: "Send a message or place an order and the business will take it from there.", ctaLabel: "Get in touch", ctaHref: "/contact" };
    }
  })();
  return { ...base, content };
}

const PAGE_SECTION_PLAN: Record<StorefrontPageKind, StorefrontSectionType[]> = {
  home: ["hero", "categoryGrid", "productGrid", "richText", "testimonials", "cta"],
  about: ["richText", "imageText", "stats", "team", "cta"],
  shop: ["categoryGrid", "productGrid", "delivery", "faq"],
  services: ["services", "pricing", "testimonials", "booking"],
  booking: ["booking", "services", "faq", "contact"],
  contact: ["contact", "map", "delivery"],
  faq: ["faq", "contact"],
  policy: ["richText", "delivery", "faq"],
  work: ["portfolio", "imageText", "cta"],
  listings: ["properties", "map", "contact"],
  menu: ["menu", "imageText", "delivery", "contact"],
  gallery: ["gallery", "imageText", "cta"],
  custom: ["richText", "cta"],
};

function planForPage(kind: StorefrontPageKind, ctx: SectionDefaultsContext): StorefrontSectionType[] {
  if (ctx.design) return storefrontPagePlan(kind, ctx.design, ctx.industryGroup);
  const plan = [...PAGE_SECTION_PLAN[kind]];
  if (kind === "home" && !["Commerce"].includes(ctx.industryGroup)) {
    return plan.filter(type => type !== "productGrid");
  }
  if (kind === "home" && ctx.industryGroup === "Food & hospitality") {
    return ["hero", "menu", "imageText", "testimonials", "delivery", "cta"];
  }
  if (kind === "home" && ctx.industryGroup === "Property & mobility") {
    return ["hero", "properties", "stats", "testimonials", "contact"];
  }
  return plan;
}

const CONTENT_SECTION_TYPES: StorefrontSectionType[] = ["productGrid", "services", "menu", "properties", "portfolio"];

/**
 * Apply the selected design recipe to a generated section: the hero keeps the
 * recipe's hero structure, catalogue sections keep the recipe's card treatment
 * and the primary content section carries the industry's signature heading.
 */
export function applyDesignToSection(section: StorefrontSection, type: StorefrontSectionType, index: number, ctx: SectionDefaultsContext): StorefrontSection {
  const design = ctx.design;
  if (!design) return section;
  const next: StorefrontSection = { ...section, content: { ...section.content }, variant: sectionVariantFor(design, type, index) };
  // Several art-direction families are named after their lead industry, so the
  // eyebrow falls back to the design recipe label to avoid repeating the industry.
  const designLabel = design.artLabel.toLowerCase() === ctx.industryName.toLowerCase() ? design.label : design.artLabel;
  if (type === "hero") {
    next.variant = design.heroLayout;
    next.content = {
      ...next.content,
      eyebrow: `${ctx.industryName.toUpperCase()} / ${designLabel.toUpperCase()}`,
    };
    return next;
  }
  if (CONTENT_SECTION_TYPES.includes(type)) {
    next.variant = design.cardLayout;
    next.content = {
      ...next.content,
      eyebrow: next.content.eyebrow ?? `${ctx.industryName.toUpperCase()} / ${design.signatureSection.toUpperCase()}`,
      title: type === primaryContentSection(design) ? design.signatureSection : next.content.title,
    };
    return next;
  }
  if (type === "testimonials") next.variant = "quote";
  if (type === "stats") next.variant = "numbers";
  if (type === "faq") next.variant = "accordion";
  return next;
}

export function defaultPagesForTemplate(input: {
  supportedPages: string[];
  context: SectionDefaultsContext;
}): Array<Omit<StorefrontPageRecord, "id" | "businessId" | "createdAt" | "updatedAt">> {
  const names = input.supportedPages.length ? input.supportedPages : ["Home", "About", "Contact"];
  const unique = [...new Set(names.map(name => name.trim()).filter(Boolean))];
  if (!unique.some(name => pageKindFromName(name) === "home")) unique.unshift("Home");
  return unique.map((name, index) => {
    const kind = pageKindFromName(name);
    const slug = kind === "home" ? "home" : slugifyPage(name);
    const sections = planForPage(kind, input.context).map((type, sectionIndex) => {
      const section = defaultSection(type, input.context, `${slug}-${type}-${sectionIndex + 1}`);
      if (!input.context.design) {
        if (type === "hero") section.variant = input.context.industryGroup === "Commerce" ? "editorial" : "centered";
        if (type === "productGrid") section.variant = "editorial-grid";
        if (type === "properties") section.variant = "listing";
        if (type === "menu") section.variant = "menu";
        if (type === "services") section.variant = "cards";
      }
      return applyDesignToSection(section, type, sectionIndex, input.context);
    });
    return {
      slug,
      title: kind === "home" ? input.context.businessName : name,
      navLabel: kind === "home" ? "Home" : name,
      kind,
      sortOrder: index,
      visible: true,
      isHome: kind === "home",
      seoTitle: kind === "home" ? `${input.context.businessName} — ${input.context.industryName}` : `${name} — ${input.context.businessName}`,
      seoDescription: kind === "home"
        ? (input.context.heroSubtitle || `${input.context.businessName} is a ${input.context.industryName.toLowerCase()} business in Nigeria.`)
        : `${name} for ${input.context.businessName}.`,
      sections,
    };
  });
}

export function defaultStorefrontDocument(input: {
  businessName: string;
  industryName: string;
  industryGroup: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: (typeof STOREFRONT_FONTS)[number];
  announcement: string;
  description: string;
  logoUrl?: string | null;
  heroImageUrl?: string | null;
}): StorefrontDocument {
  return {
    theme: {
      paperColor: "#FBFAF7",
      inkColor: "#292823",
      softColor: "#EFEAE2",
      accentColor: input.accentColor,
      primaryColor: input.primaryColor,
      fontFamily: input.fontFamily,
      headingFont: input.fontFamily,
      baseFontSize: 16,
      headingScale: 1,
      radius: 4,
      buttonStyle: "solid",
      containerWidth: 1200,
      sectionSpacing: 1,
      customCss: "",
    },
    header: {
      style: "minimal",
      sticky: true,
      announcement: input.announcement,
      announcementHref: "",
      showAnnouncement: true,
      showSearch: true,
      ctaLabel: "Contact",
      ctaHref: "/contact",
      logoUrl: input.logoUrl ?? null,
      logoText: input.businessName,
    },
    footer: {
      style: "editorial",
      note: `© ${new Date().getFullYear()} ${input.businessName}. All rights reserved.`,
      columns: [
        { title: "Explore", links: [{ label: "Home", href: "/" }, { label: "About", href: "/about" }, { label: "Contact", href: "/contact" }] },
      ],
      social: [],
    },
    seo: {
      title: `${input.businessName} — ${input.industryName}`,
      description: input.description.slice(0, 320),
      ogImage: input.heroImageUrl ?? null,
      favicon: input.logoUrl ?? null,
      robots: "index,follow",
      canonical: "",
      sitemapEnabled: true,
      structuredData: true,
      analyticsProvider: "none",
      analyticsId: "",
      notFoundTitle: "Page not found",
      notFoundBody: "The page you are looking for may have moved or no longer exists.",
    },
    domain: {
      subdomain: "",
      customDomain: "",
      verificationToken: "",
      status: "none",
      verifiedAt: null,
    },
  };
}
