import {
  resolveIndustryDesign, type ConversionFlow, type IndustryFamily,
} from "./industryArtDirection";
import {
  recipeSectionVariants, type ContentVariant, type DesignDensity, type FooterVariant, type HeroVariant,
  type MotionVariant, type NavVariant, type SectionVariant, type StoryVariant, type SurfaceVariant,
  type TemplateComposition, type TypeVariant,
} from "./templateDesign";
import type { StorefrontPageKind, StorefrontSectionType } from "./storefrontContent";

/**
 * Structural hero layouts understood by the storefront renderer. Every design
 * recipe hero variant maps onto one of these, so a merchant keeps the hero
 * structure they chose in the marketplace instead of a generic banner.
 */
export type StorefrontHeroLayout = "split" | "cinematic" | "centered" | "collage" | "showcase";

/** Product and content presentation styles understood by the storefront renderer. */
export type StorefrontCardLayout = "editorial" | "dense" | "rail" | "bento" | "masonry" | "list" | "listing" | "case";

export type StorefrontDesign = {
  key: string;
  label: string;
  composition: TemplateComposition;
  artFamily: IndustryFamily;
  artSignature: string;
  artLabel: string;
  conversion: ConversionFlow;
  nav: NavVariant;
  hero: HeroVariant;
  heroLayout: StorefrontHeroLayout;
  content: ContentVariant;
  cardLayout: StorefrontCardLayout;
  story: StoryVariant;
  footer: FooterVariant;
  type: TypeVariant;
  surface: SurfaceVariant;
  density: DesignDensity;
  motion: MotionVariant;
  signatureSection: string;
  sectionVariants: SectionVariant[];
  /** Stable comparison key used by regression tests. */
  signature: string;
};

export type StorefrontDesignSource = {
  designKey?: string | null;
  industrySlug?: string | null;
  industryGroup?: string | null;
  name?: string | null;
};

const HERO_LAYOUTS: Record<HeroVariant, StorefrontHeroLayout> = {
  "editorial-split": "split",
  "split-panel": "split",
  "product-stage": "split",
  "product-focus": "split",
  "craft-detail": "split",
  "service-trust": "split",
  "case-study": "split",
  "cinematic": "cinematic",
  "campaign-cover": "cinematic",
  "statement": "cinematic",
  "centered-type": "centered",
  "local-welcome": "centered",
  "collage": "collage",
  "bento": "collage",
  "lookbook": "collage",
  "stay-gallery": "collage",
  "event-gallery": "collage",
  "search": "showcase",
  "search-results": "showcase",
  "booking": "showcase",
  "menu": "showcase",
  "menu-board": "showcase",
  "package-board": "showcase",
  "shelf": "showcase",
  "inventory-grid": "showcase",
  "course-catalogue": "showcase",
  "coverage-map": "showcase",
  "trade-spec": "showcase",
};

const CARD_LAYOUTS: Record<ContentVariant, StorefrontCardLayout> = {
  "editorial-grid": "editorial",
  "collection-grid": "editorial",
  "lookbook": "editorial",
  "dense-grid": "dense",
  "shelf": "dense",
  "inventory-grid": "dense",
  "rail": "rail",
  "lookbook-rail": "rail",
  "gift-edit": "rail",
  "bento": "bento",
  "masonry": "masonry",
  "craft-detail": "masonry",
  "event-gallery": "masonry",
  "spec-list": "list",
  "coverage-list": "list",
  "trade-spec": "list",
  "menu-list": "list",
  "menu-board": "list",
  "service-list": "list",
  "service-pricing": "list",
  "clinic-services": "list",
  "course-list": "list",
  "package-tiers": "list",
  "timeline": "list",
  "size-fit": "list",
  "property-grid": "listing",
  "property-results": "listing",
  "room-list": "listing",
  "vehicle-list": "listing",
  "case-grid": "case",
  "case-study-grid": "case",
};

export function heroLayoutFor(hero: HeroVariant): StorefrontHeroLayout {
  return HERO_LAYOUTS[hero] ?? "split";
}

export function cardLayoutFor(content: ContentVariant): StorefrontCardLayout {
  return CARD_LAYOUTS[content] ?? "editorial";
}

/**
 * Resolve the complete design identity a merchant selected in the marketplace.
 * The same resolver drives the marketplace preview, the website builder canvas
 * and the published storefront, so all three render one design.
 */
export function storefrontDesignFor(source: StorefrontDesignSource | null | undefined): StorefrontDesign {
  const resolved = resolveIndustryDesign(
    source?.designKey ?? null,
    source?.industrySlug ?? null,
    source?.industryGroup ?? null,
  );
  return designFromResolved(resolved);
}

function designFromResolved(resolved: ReturnType<typeof resolveIndustryDesign>): StorefrontDesign {
  const heroLayout = heroLayoutFor(resolved.hero);
  const cardLayout = cardLayoutFor(resolved.content);
  return {
    key: resolved.key,
    label: resolved.label,
    composition: resolved.composition,
    artFamily: resolved.artFamily,
    artSignature: resolved.artSignature,
    artLabel: resolved.artDirection.label,
    conversion: resolved.conversion,
    nav: resolved.nav,
    hero: resolved.hero,
    heroLayout,
    content: resolved.content,
    cardLayout,
    story: resolved.story,
    footer: resolved.footer,
    type: resolved.type,
    surface: resolved.surface,
    density: resolved.density,
    motion: resolved.motion,
    signatureSection: resolved.artDirection.signatureSection,
    sectionVariants: recipeSectionVariants(resolved, 8),
    signature: [
      resolved.key, resolved.composition, resolved.nav, resolved.hero, heroLayout,
      resolved.content, cardLayout, resolved.story, resolved.footer, resolved.type,
      resolved.surface, resolved.density, resolved.motion, resolved.artFamily, resolved.artSignature,
    ].join("|"),
  };
}

/** Class list applied to the storefront root so CSS can express the recipe. */
export function storefrontDesignClasses(design: StorefrontDesign, designKey?: string | null): string[] {
  return [
    `sf-recipe-${design.key}`,
    `sf-composition-${design.composition}`,
    `sf-nav-${design.nav}`,
    `sf-hero-layout-${design.heroLayout}`,
    `sf-hero-variant-${design.hero}`,
    `sf-cards-${design.cardLayout}`,
    `sf-density-${design.density}`,
    `sf-surface-${design.surface}`,
    `sf-type-${design.type}`,
    `sf-motion-${design.motion}`,
    `sf-conversion-${design.conversion}`,
    designKey ? `sf-design-${designKey}` : "",
  ].filter(Boolean);
}

/** Data attributes applied to the storefront root, used by QA and regression tests. */
export function storefrontDesignDataAttributes(design: StorefrontDesign, designKey?: string | null): Record<string, string> {
  return {
    "data-recipe": design.key,
    "data-composition": design.composition,
    "data-nav": design.nav,
    "data-hero": design.hero,
    "data-hero-layout": design.heroLayout,
    "data-content": design.content,
    "data-card-layout": design.cardLayout,
    "data-story": design.story,
    "data-footer": design.footer,
    "data-surface": design.surface,
    "data-density": design.density,
    "data-type": design.type,
    "data-motion": design.motion,
    "data-conversion": design.conversion,
    "data-art-family": design.artFamily,
    "data-design-key": designKey ?? "",
    "data-design-signature": design.signature,
  };
}

/**
 * The primary catalogue/content section for a design. A clinic gets services,
 * a restaurant a menu, an agency projects and a shop products, instead of every
 * industry receiving the same e-commerce arrangement.
 */
export function primaryContentSection(design: StorefrontDesign): StorefrontSectionType {
  if (design.cardLayout === "listing" || design.conversion === "viewing") return "properties";
  if (design.conversion === "cart") return "productGrid";
  if (design.conversion === "booking" || design.conversion === "enrolment" || design.conversion === "quote" || design.conversion === "enquiry") {
    return "services";
  }
  if (design.conversion === "order") {
    return design.artFamily === "food-menu" || design.artFamily === "catering-events" ? "menu" : "services";
  }
  if (design.conversion === "reservation") {
    return design.artFamily === "food-menu" || design.artFamily === "catering-events" ? "menu" : "productGrid";
  }
  return design.cardLayout === "case" ? "portfolio" : "productGrid";
}

function proofSection(design: StorefrontDesign): StorefrontSectionType {
  if (design.story === "quote") return "testimonials";
  if (design.story === "numbers") return "stats";
  if (design.story === "gallery") return "gallery";
  if (design.story === "process") return "delivery";
  return "testimonials";
}

function dedupe(types: StorefrontSectionType[]): StorefrontSectionType[] {
  return types.filter((type, index) => types.indexOf(type) === index);
}

/**
 * Page composition derived from the selected design recipe. The recipe's own
 * section rhythm is preserved for the home page; other page kinds stay
 * functional but pick industry-appropriate sections.
 */
export function storefrontPagePlan(
  kind: StorefrontPageKind,
  design: StorefrontDesign,
  industryGroup?: string | null,
): StorefrontSectionType[] {
  const commerce = !industryGroup || ["Commerce", "Retail", "Fashion", "fashion"].includes(industryGroup);
  const primary = primaryContentSection(design);
  const proof = proofSection(design);
  const secondary: StorefrontSectionType = commerce
    ? "categoryGrid"
    : design.cardLayout === "case" || design.cardLayout === "masonry"
      ? "gallery"
      : "imageText";

  switch (kind) {
    case "home":
      return dedupe(["hero", primary, secondary, proof, commerce ? "delivery" : "trust", "cta"]);
    case "about":
      return dedupe(["richText", "imageText", "stats", "team", "cta"]);
    case "shop":
      return commerce
        ? ["categoryGrid", "productGrid", "delivery", "faq"]
        : dedupe([primary, "richText", "trust", "faq"]);
    case "services":
      return ["services", "pricing", "testimonials", "booking"];
    case "booking":
      return ["booking", "services", "faq", "contact"];
    case "contact":
      return ["contact", "map", "delivery"];
    case "faq":
      return ["faq", "contact"];
    case "policy":
      return ["richText", "delivery", "faq"];
    case "work":
      return ["portfolio", "imageText", "testimonials", "cta"];
    case "listings":
      return ["properties", "map", "contact"];
    case "menu":
      return ["menu", "gallery", "delivery", "contact"];
    case "gallery":
      return ["gallery", "imageText", "cta"];
    case "custom":
    default:
      return ["richText", "cta"];
  }
}

/** Section-level design treatment for a section position on a page. */
export function sectionVariantFor(
  design: StorefrontDesign,
  type: StorefrontSectionType,
  index: number,
): SectionVariant {
  if (type === "hero") return "feature";
  if (type === "testimonials") return "quote";
  if (type === "stats") return "numbers";
  if (type === "faq") return "accordion";
  if (type === "cta") return "cta";
  if (type === "portfolio" || type === "gallery") return "gallery";
  if (type === "richText") return design.story === "manifesto" ? "manifesto" : "story";
  return design.sectionVariants[index % design.sectionVariants.length] ?? "feature";
}
