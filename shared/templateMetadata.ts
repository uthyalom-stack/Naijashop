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

export type SiteTemplateSampleContent = {
  heroTitle: string;
  heroSubtitle: string;
  ctaLabel: string;
  categories: string[];
  products: string[];
  sections: Array<{ title: string; body: string }>;
};

export type SiteTemplatePreviewConfig = {
  viewports: Array<"desktop" | "tablet" | "mobile">;
  demoMode: true;
  mobile: { width: 390; height: 844 };
  tablet: { width: 768; height: 1024 };
};

export type TemplateSnapshotDesignConfig = {
  composition: TemplateComposition;
  hero: "image" | "split" | "banner" | "center" | "editorial";
  font: "serif" | "sans" | "display";
  density: "airy" | "balanced" | "dense";
  palette: string[];
  sections: string[];
  navigation: string;
  cardStyle: string;
  industryName: string;
  industryGroup: string;
  modules: string[];
};

export type TemplateSnapshot = {
  id: string;
  version: number;
  industrySlug: string;
  industryName: string;
  industryGroup?: string;
  industrySubcategories?: string[];
  name: string;
  description: string;
  style: string;
  layout: string;
  designKey: string;
  designConfig: TemplateSnapshotDesignConfig;
  supportedPages: string[];
  supportedFeatures: string[];
  sampleContent: SiteTemplateSampleContent;
  previewConfig: SiteTemplatePreviewConfig;
  access: "Free" | "Premium";
  minPlan: string;
  featured: boolean;
  previewImage: string | null;
  sortOrder: number;
  status: string;
};

const commercePages = ["Home", "Shop", "About", "Contact"];
const servicePages = ["Home", "Services", "Bookings", "About", "Contact"];
const portfolioPages = ["Home", "Work", "About", "Contact"];
const listingPages = ["Home", "Listings", "About", "Contact"];
const localPages = ["Home", "Services", "About", "Contact"];

export function supportedPagesForComposition(composition: TemplateComposition | string): string[] {
  switch (composition) {
    case "booking":
      return servicePages;
    case "portfolio":
      return portfolioPages;
    case "listing":
      return listingPages;
    case "local":
      return localPages;
    default:
      return commercePages;
  }
}

export function previewConfigForTemplate(): SiteTemplatePreviewConfig {
  return {
    viewports: ["desktop", "tablet", "mobile"],
    demoMode: true,
    mobile: { width: 390, height: 844 },
    tablet: { width: 768, height: 1024 },
  };
}

export function sampleContentForTemplate(input: {
  name: string;
  industryName: string;
  composition: TemplateComposition | string;
  sections?: string[];
  categories?: string[];
  products?: string[];
}): SiteTemplateSampleContent {
  const categories = input.categories?.length
    ? input.categories
    : ["Featured", "New arrivals", "Popular"];
  const products = input.products?.length
    ? input.products
    : ["The Signature Edit", "Everyday Essential", "The Weekend Selection"];
  const sectionNames = input.sections?.length
    ? input.sections
    : ["Welcome", "Featured selection", "Our story", "Contact"];
  return {
    heroTitle:
      input.composition === "booking"
        ? `Book time with ${input.industryName}.`
        : input.composition === "portfolio"
          ? `Work with a point of view.`
          : input.composition === "trade"
            ? `A clearer way to source.`
            : input.composition === "local"
              ? `Good service, close to home.`
              : `A considered home for ${input.industryName.toLowerCase()}.`,
    heroSubtitle: `A complete starting point for ${input.industryName.toLowerCase()} businesses. Replace the sample content with your own.`,
    ctaLabel:
      input.composition === "booking"
        ? "Book an appointment"
        : input.composition === "trade"
          ? "Request a quote"
          : input.composition === "portfolio"
            ? "Start a project"
            : "Explore the collection",
    categories,
    products,
    sections: sectionNames.map((title, index) => ({
      title,
      body: `Sample ${title.toLowerCase()} content for this template. Edit this section in the website builder.`,
    })),
  };
}

export function normalizeTemplatePages(value: unknown, composition: TemplateComposition | string): string[] {
  if (Array.isArray(value)) {
    const pages = value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    if (pages.length) return [...new Set(pages.map(page => page.trim()))];
  }
  return supportedPagesForComposition(composition);
}
