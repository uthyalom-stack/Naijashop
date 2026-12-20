export type TemplateComposition =
  | "editorial"
  | "catalogue"
  | "bento"
  | "minimal"
  | "lookbook"
  | "booking"
  | "portfolio"
  | "local"
  | "trade"
  | "listing";

export type TemplateIndustryGroup =
  | "Commerce"
  | "Food & hospitality"
  | "Services"
  | "Property & mobility"
  | "Creative & professional";

export type DesignDensity = "airy" | "balanced" | "dense";

export type NavVariant =
  | "minimal"
  | "centered"
  | "split"
  | "overlay"
  | "sidebar"
  | "utility"
  | "pill";

export type HeroVariant =
  | "editorial-split"
  | "cinematic"
  | "centered-type"
  | "collage"
  | "bento"
  | "search"
  | "booking"
  | "menu"
  | "lookbook"
  | "statement"
  | "product-stage"
  | "split-panel"
  | "campaign-cover"
  | "product-focus"
  | "menu-board"
  | "package-board"
  | "stay-gallery"
  | "search-results"
  | "inventory-grid"
  | "service-trust"
  | "course-catalogue"
  | "case-study"
  | "coverage-map"
  | "craft-detail"
  | "shelf"
  | "event-gallery"
  | "local-welcome"
  | "trade-spec";

export type ContentVariant =
  | "editorial-grid"
  | "dense-grid"
  | "masonry"
  | "rail"
  | "bento"
  | "spec-list"
  | "menu-list"
  | "property-grid"
  | "lookbook"
  | "service-list"
  | "case-grid"
  | "timeline"
  | "collection-grid"
  | "lookbook-rail"
  | "size-fit"
  | "craft-detail"
  | "gift-edit"
  | "menu-board"
  | "package-tiers"
  | "room-list"
  | "property-results"
  | "vehicle-list"
  | "service-pricing"
  | "course-list"
  | "case-study-grid"
  | "coverage-list"
  | "clinic-services"
  | "event-gallery"
  | "shelf"
  | "inventory-grid"
  | "trade-spec";

export type StoryVariant =
  | "split"
  | "stack"
  | "numbers"
  | "quote"
  | "process"
  | "gallery"
  | "accordion"
  | "tabs"
  | "manifesto";

export type FooterVariant = "editorial" | "compact" | "columns" | "statement" | "utility";

export type TypeVariant =
  | "serif-editorial"
  | "sans-modern"
  | "display-bold"
  | "mono-technical"
  | "serif-classic"
  | "sans-friendly"
  | "condensed";

export type SurfaceVariant = "paper" | "ink" | "soft" | "accent" | "split" | "grid";

export type MotionVariant = "none" | "reveal" | "hover-lift" | "marquee" | "parallax";

export type SectionVariant =
  | "feature"
  | "grid"
  | "story"
  | "gallery"
  | "quote"
  | "proof"
  | "process"
  | "numbers"
  | "accordion"
  | "tabs"
  | "manifesto"
  | "cta";

export type DesignRecipe = {
  key: string;
  label: string;
  description: string;
  composition: TemplateComposition;
  style: string;
  layout: string;
  nav: NavVariant;
  hero: HeroVariant;
  content: ContentVariant;
  story: StoryVariant;
  footer: FooterVariant;
  type: TypeVariant;
  surface: SurfaceVariant;
  density: DesignDensity;
  motion: MotionVariant;
  sections: SectionVariant[];
};

export const SECTION_VARIANTS: SectionVariant[] = [
  "feature", "grid", "story", "gallery", "quote", "proof",
  "process", "numbers", "accordion", "tabs", "manifesto", "cta",
];

function recipe(input: Omit<DesignRecipe, "description"> & { description?: string }): DesignRecipe {
  return {
    ...input,
    description: input.description ?? `${input.label} is a ${input.density} ${input.style.toLowerCase()} composition with a ${input.hero.replace(/-/g, " ")} hero and ${input.content.replace(/-/g, " ")} presentation.`,
  };
}

/**
 * Twenty deliberate design directions. Each recipe differs in navigation,
 * hero, content presentation, story rhythm, footer, type system and surface.
 * The key is the stable template designKey, so existing published records and
 * storefront snapshots keep resolving to a real design.
 */
export const DESIGN_RECIPES: Record<string, DesignRecipe> = {
  "editorial-luxe": recipe({
    key: "editorial-luxe", label: "Editorial Atelier", composition: "editorial",
    style: "Luxury", layout: "Editorial", nav: "centered", hero: "cinematic",
    content: "editorial-grid", story: "split", footer: "editorial", type: "serif-editorial",
    surface: "paper", density: "airy", motion: "reveal",
    sections: ["feature", "story", "gallery", "quote", "cta"],
  }),
  "catalogue-first": recipe({
    key: "catalogue-first", label: "Catalogue Index", composition: "catalogue",
    style: "Clean", layout: "Catalogue-first", nav: "utility", hero: "search",
    content: "dense-grid", story: "numbers", footer: "compact", type: "sans-modern",
    surface: "soft", density: "dense", motion: "hover-lift",
    sections: ["grid", "feature", "proof", "accordion", "cta"],
  }),
  "street-culture": recipe({
    key: "street-culture", label: "Bento Drop", composition: "bento",
    style: "Bold", layout: "Image-led", nav: "pill", hero: "bento",
    content: "bento", story: "manifesto", footer: "statement", type: "display-bold",
    surface: "ink", density: "balanced", motion: "marquee",
    sections: ["feature", "gallery", "manifesto", "grid", "cta"],
  }),
  "minimal-boutique": recipe({
    key: "minimal-boutique", label: "Quiet Minimal", composition: "minimal",
    style: "Minimalist", layout: "Grid-based", nav: "minimal", hero: "centered-type",
    content: "editorial-grid", story: "quote", footer: "compact", type: "sans-friendly",
    surface: "paper", density: "airy", motion: "reveal",
    sections: ["feature", "grid", "story", "quote", "cta"],
  }),
  "lookbook": recipe({
    key: "lookbook", label: "Lookbook Rail", composition: "lookbook",
    style: "Editorial", layout: "Editorial", nav: "overlay", hero: "lookbook",
    content: "rail", story: "gallery", footer: "editorial", type: "serif-classic",
    surface: "split", density: "airy", motion: "parallax",
    sections: ["gallery", "story", "feature", "quote", "cta"],
  }),
  "booking-studio": recipe({
    key: "booking-studio", label: "Booking Suite", composition: "booking",
    style: "Professional", layout: "Booking-focused", nav: "split", hero: "booking",
    content: "service-list", story: "process", footer: "columns", type: "serif-editorial",
    surface: "soft", density: "balanced", motion: "hover-lift",
    sections: ["grid", "feature", "process", "quote", "cta"],
  }),
  "portfolio-masonry": recipe({
    key: "portfolio-masonry", label: "Masonry Studio", composition: "portfolio",
    style: "Creative", layout: "Content-focused", nav: "overlay", hero: "statement",
    content: "masonry", story: "process", footer: "statement", type: "display-bold",
    surface: "ink", density: "airy", motion: "reveal",
    sections: ["gallery", "story", "process", "quote", "cta"],
  }),
  "local-trust": recipe({
    key: "local-trust", label: "Neighbourhood", composition: "local",
    style: "Traditional", layout: "Single-page", nav: "minimal", hero: "split-panel",
    content: "service-list", story: "numbers", footer: "compact", type: "sans-friendly",
    surface: "paper", density: "balanced", motion: "none",
    sections: ["feature", "grid", "proof", "numbers", "cta"],
  }),
  "b2b-trade": recipe({
    key: "b2b-trade", label: "Trade Specification", composition: "trade",
    style: "Corporate", layout: "Product-focused", nav: "utility", hero: "split-panel",
    content: "spec-list", story: "accordion", footer: "utility", type: "mono-technical",
    surface: "grid", density: "dense", motion: "none",
    sections: ["grid", "feature", "process", "numbers", "cta"],
  }),
  "structured-listings": recipe({
    key: "structured-listings", label: "Listing Search", composition: "listing",
    style: "Modern", layout: "Multi-page", nav: "split", hero: "search",
    content: "property-grid", story: "tabs", footer: "columns", type: "sans-modern",
    surface: "soft", density: "balanced", motion: "hover-lift",
    sections: ["grid", "feature", "tabs", "proof", "cta"],
  }),
  "alt-category-index": recipe({
    key: "alt-category-index", label: "Category Index", composition: "catalogue",
    style: "Clean", layout: "Catalogue-first", nav: "sidebar", hero: "centered-type",
    content: "dense-grid", story: "accordion", footer: "compact", type: "sans-modern",
    surface: "paper", density: "dense", motion: "reveal",
    sections: ["grid", "feature", "accordion", "proof", "cta"],
  }),
  "alt-drop-campaign": recipe({
    key: "alt-drop-campaign", label: "Cinematic Campaign", composition: "bento",
    style: "Colourful", layout: "Image-led", nav: "overlay", hero: "cinematic",
    content: "rail", story: "gallery", footer: "statement", type: "display-bold",
    surface: "ink", density: "balanced", motion: "marquee",
    sections: ["gallery", "feature", "story", "quote", "cta"],
  }),
  "alt-quick-order": recipe({
    key: "alt-quick-order", label: "Quick Order Desk", composition: "trade",
    style: "Modern", layout: "Product-focused", nav: "utility", hero: "split-panel",
    content: "spec-list", story: "numbers", footer: "utility", type: "mono-technical",
    surface: "grid", density: "dense", motion: "none",
    sections: ["grid", "feature", "proof", "numbers", "cta"],
  }),
  "alt-service-menu": recipe({
    key: "alt-service-menu", label: "Service Menu", composition: "booking",
    style: "Minimalist", layout: "Service-focused", nav: "centered", hero: "menu",
    content: "menu-list", story: "quote", footer: "columns", type: "serif-classic",
    surface: "soft", density: "balanced", motion: "hover-lift",
    sections: ["grid", "feature", "quote", "process", "cta"],
  }),
  "alt-team-practice": recipe({
    key: "alt-team-practice", label: "Team Practice", composition: "portfolio",
    style: "Professional", layout: "Content-focused", nav: "split", hero: "editorial-split",
    content: "case-grid", story: "process", footer: "columns", type: "serif-editorial",
    surface: "paper", density: "airy", motion: "reveal",
    sections: ["feature", "grid", "process", "quote", "cta"],
  }),
  "alt-property-finder": recipe({
    key: "alt-property-finder", label: "Property Finder", composition: "listing",
    style: "Modern", layout: "Multi-page", nav: "pill", hero: "search",
    content: "property-grid", story: "numbers", footer: "compact", type: "sans-modern",
    surface: "paper", density: "balanced", motion: "hover-lift",
    sections: ["grid", "feature", "tabs", "numbers", "cta"],
  }),
  "alt-availability": recipe({
    key: "alt-availability", label: "Availability Board", composition: "booking",
    style: "Playful", layout: "Booking-focused", nav: "pill", hero: "booking",
    content: "service-list", story: "tabs", footer: "compact", type: "sans-friendly",
    surface: "accent", density: "balanced", motion: "reveal",
    sections: ["grid", "feature", "tabs", "process", "cta"],
  }),
  "alt-wholesale-quote": recipe({
    key: "alt-wholesale-quote", label: "Wholesale Quote", composition: "trade",
    style: "Corporate", layout: "Product-focused", nav: "utility", hero: "split-panel",
    content: "spec-list", story: "accordion", footer: "utility", type: "mono-technical",
    surface: "grid", density: "dense", motion: "none",
    sections: ["grid", "feature", "numbers", "process", "cta"],
  }),
  "alt-case-study": recipe({
    key: "alt-case-study", label: "Case Study Journal", composition: "portfolio",
    style: "Editorial", layout: "Content-focused", nav: "overlay", hero: "case-study",
    content: "case-grid", story: "split", footer: "editorial", type: "serif-editorial",
    surface: "paper", density: "airy", motion: "reveal",
    sections: ["gallery", "story", "quote", "process", "cta"],
  }),
  "alt-local-guide": recipe({
    key: "alt-local-guide", label: "Local Guide", composition: "local",
    style: "African-inspired", layout: "Single-page", nav: "minimal", hero: "split-panel",
    content: "menu-list", story: "numbers", footer: "compact", type: "sans-friendly",
    surface: "split", density: "balanced", motion: "none",
    sections: ["feature", "grid", "proof", "numbers", "cta"],
  }),
};

export const DESIGN_RECIPE_KEYS = Object.keys(DESIGN_RECIPES);

const FALLBACK_RECIPE = DESIGN_RECIPES["editorial-luxe"];

export function getDesignRecipe(key: string | null | undefined): DesignRecipe {
  return (key && DESIGN_RECIPES[key]) || FALLBACK_RECIPE;
}

type GroupOverride = Partial<Pick<DesignRecipe, "hero" | "content" | "story">>;

const groupOverrides: Record<TemplateIndustryGroup, GroupOverride> = {
  "Commerce": {},
  "Food & hospitality": {
    hero: "menu",
    content: "menu-list",
    story: "process",
  },
  "Services": {
    hero: "booking",
    content: "service-list",
    story: "process",
  },
  "Property & mobility": {
    hero: "search",
    content: "property-grid",
    story: "tabs",
  },
  "Creative & professional": {
    content: "case-grid",
    story: "manifesto",
  },
};

const commerceContent: ContentVariant[] = ["editorial-grid", "dense-grid", "rail", "bento", "lookbook"];
const commerceHeroes: HeroVariant[] = ["editorial-split", "cinematic", "centered-type", "collage", "lookbook"];

/**
 * Resolve a recipe for an industry. Commerce keeps the recipe's own
 * composition. Other groups swap only the commerce-led hero/content/story for
 * an industry-appropriate equivalent, preserving the recipe's distinct nav,
 * type, surface, density, motion and section rhythm.
 */
export function resolveIndustryRecipe(
  key: string | null | undefined,
  industryGroup: string | null | undefined,
): DesignRecipe {
  const base = getDesignRecipe(key);
  const group = (industryGroup && industryGroup in groupOverrides ? industryGroup : "Commerce") as TemplateIndustryGroup;
  const override = groupOverrides[group];
  if (!override || group === "Commerce") return base;

  const next: DesignRecipe = { ...base };
  if (override.hero && commerceHeroes.includes(base.hero)) next.hero = override.hero;
  if (override.content && commerceContent.includes(base.content)) next.content = override.content;
  if (override.story && base.story === "split") next.story = override.story;
  return next;
}

export function designRecipeSignature(recipe: DesignRecipe & { artFamily?: string; artSignature?: string }): string {
  return [
    recipe.artFamily ?? "", recipe.artSignature ?? "",
    recipe.nav, recipe.hero, recipe.content, recipe.story, recipe.footer,
    recipe.type, recipe.surface, recipe.density, recipe.motion,
    recipe.sections.join(","),
  ].join("|");
}

export function recipeSectionVariants(recipe: DesignRecipe, count: number): SectionVariant[] {
  return Array.from({ length: Math.max(0, count) }, (_, index) => recipe.sections[index % recipe.sections.length]);
}

export function isDesignRecipeKey(key: string | null | undefined): key is string {
  return Boolean(key && DESIGN_RECIPES[key]);
}

export type HeroCopy = { title: string; subtitle: string; action: string; eyebrow: string };

export const INDUSTRY_HERO_COPY: Record<string, HeroCopy> = {
  fashion: { title: "A wardrobe with its own point of view.", subtitle: "Discover considered pieces, new collections and the details behind the label.", action: "Shop the collection", eyebrow: "THE COLLECTION / MADE TO BE WORN" },
  "bags-accessories": { title: "Accessories with a considered point of view.", subtitle: "Explore bags, everyday carry and finishing details for your wardrobe.", action: "Explore accessories", eyebrow: "ACCESSORIES / THE FINISHING TOUCH" },
  footwear: { title: "Find your next everyday favourite.", subtitle: "Explore footwear by silhouette, occasion and fit, with the details that make choosing easier.", action: "Explore footwear", eyebrow: "FOOTWEAR / FIND YOUR FIT" },
  beauty: { title: "A better ritual starts here.", subtitle: "Explore trusted beauty essentials, treatments and a routine made around you.", action: "Explore the edit", eyebrow: "BEAUTY / YOUR DAILY RITUAL" },
  "hair-wigs": { title: "Texture, length and a look that feels like you.", subtitle: "Explore styles, care guidance and the details that make choosing easier.", action: "Explore the collection", eyebrow: "HAIR / CRAFTED FOR YOU" },
  restaurant: { title: "Good food deserves a proper introduction.", subtitle: "Explore the menu, discover house favourites and place an order when you are ready.", action: "Explore the menu", eyebrow: "THE MENU / MADE FRESH" },
  restaurants: { title: "Good food deserves a proper introduction.", subtitle: "Explore the menu, discover house favourites and place an order when you are ready.", action: "Explore the menu", eyebrow: "THE MENU / MADE FRESH" },
  grocery: { title: "Your neighbourhood market, online.", subtitle: "Shop everyday essentials, fresh produce and pantry staples in one simple place.", action: "Shop groceries", eyebrow: "THE MARKET / EVERYDAY ESSENTIALS" },
  electronics: { title: "The right tech. Clear details.", subtitle: "Compare useful specifications, explore reliable devices and find the right setup.", action: "Browse devices", eyebrow: "TECH / DETAILS THAT MATTER" },
  furniture: { title: "Make room for better living.", subtitle: "Explore considered furniture, useful dimensions and pieces designed for everyday spaces.", action: "Explore the collection", eyebrow: "HOME / OBJECTS FOR LIVING" },
  "real-estate": { title: "Find a place that feels right.", subtitle: "Explore available properties, compare the details and arrange a viewing with confidence.", action: "Explore properties", eyebrow: "PROPERTY / FIND YOUR PLACE" },
  hotel: { title: "Stay somewhere worth remembering.", subtitle: "Explore rooms, amenities and local experiences before planning your next stay.", action: "Explore stays", eyebrow: "HOSPITALITY / YOUR NEXT STAY" },
  logistics: { title: "Move it with more certainty.", subtitle: "Explore delivery services, coverage and shipment support from one clear starting point.", action: "Request a delivery", eyebrow: "LOGISTICS / MOVING BUSINESS FORWARD" },
  automotive: { title: "The details behind your next drive.", subtitle: "Explore available vehicles, compare specifications and arrange an inspection.", action: "Browse vehicles", eyebrow: "MOTORING / FIND YOUR NEXT DRIVE" },
  photography: { title: "Stories told through the frame.", subtitle: "Explore selected work, discover the approach and enquire about your next project.", action: "View selected work", eyebrow: "THE PORTFOLIO / SELECTED STORIES" },
  education: { title: "Learn something that moves you forward.", subtitle: "Explore programmes, course details and the next available learning opportunity.", action: "Explore programmes", eyebrow: "LEARNING / BUILD YOUR NEXT SKILL" },
  consulting: { title: "Clear expertise. Practical outcomes.", subtitle: "Explore specialist services, relevant experience and a straightforward way to start a conversation.", action: "Explore services", eyebrow: "EXPERTISE / HERE TO HELP" },
  legal: { title: "Trusted guidance for important decisions.", subtitle: "Explore practice areas, understand the process and arrange a confidential consultation.", action: "Explore practice areas", eyebrow: "LEGAL SERVICES / CLEAR GUIDANCE" },
  accounting: { title: "Clarity for your business finances.", subtitle: "Explore accounting, tax and advisory support for your next stage of growth.", action: "Explore services", eyebrow: "ACCOUNTING / FINANCIAL CLARITY" },
  "digital-agency": { title: "Digital work built around outcomes.", subtitle: "Explore capabilities, selected projects and a practical way to start your brief.", action: "Explore capabilities", eyebrow: "DIGITAL STUDIO / BUILT TO PERFORM" },
  salon: { title: "A considered appointment, from start to finish.", subtitle: "Explore services, meet the team and request a time that works for you.", action: "Book an appointment", eyebrow: "SALON / YOUR TIME, WELL SPENT" },
  construction: { title: "Built with clarity from the first conversation.", subtitle: "Explore projects, service scopes and a straightforward way to request a quote.", action: "Discuss a project", eyebrow: "BUILD / PLANNED AND DELIVERED" },
  agriculture: { title: "Good produce starts with good practice.", subtitle: "Explore seasonal availability, bulk supply and delivery options.", action: "Explore produce", eyebrow: "FARM / FROM SOURCE TO MARKET" },
};

export const GROUP_HERO_COPY: Record<TemplateIndustryGroup, HeroCopy> = {
  "Food & hospitality": { title: "A table worth coming back to.", subtitle: "Explore the menu, the experience and the easiest way to book or order.", action: "Explore the menu", eyebrow: "FOOD & HOSPITALITY / MADE FOR YOU" },
  "Services": { title: "Good service starts with a clear next step.", subtitle: "Explore what is available, meet the people behind it and request a time.", action: "Explore services", eyebrow: "SERVICES / EXPERT SUPPORT" },
  "Property & mobility": { title: "Find the right place, with the facts in view.", subtitle: "Compare available options, key details and the next step to arrange a viewing.", action: "Explore options", eyebrow: "PROPERTY & MOBILITY / FIND YOUR FIT" },
  "Creative & professional": { title: "Work with a point of view.", subtitle: "Explore selected projects, specialist capabilities and a practical way to start a brief.", action: "Start a conversation", eyebrow: "STUDIO / SELECTED WORK" },
  "Commerce": { title: "A considered home for what you sell.", subtitle: "Explore the collection, the details behind it and a simple way to order.", action: "Explore the collection", eyebrow: "THE COLLECTION / MADE FOR EVERYDAY" },
};

export function heroCopyFor(industrySlug: string, industryGroup?: string | null): HeroCopy {
  const group = (industryGroup && industryGroup in GROUP_HERO_COPY ? industryGroup : "Commerce") as TemplateIndustryGroup;
  return INDUSTRY_HERO_COPY[industrySlug] ?? GROUP_HERO_COPY[group];
}
