import type { TemplateComposition } from "../../../../shared/templateDesign";

export type DesignConfig = {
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
  recipe?: string;
  artDirection?: {
    family: string;
    label: string;
    signature: string;
    signatureSection: string;
    conversion: string;
    imageryKey: string;
  };
};

export type TemplateSampleContent = {
  heroTitle: string;
  heroSubtitle: string;
  ctaLabel: string;
  categories: string[];
  products: string[];
  sections: Array<{ title: string; body: string }>;
};

export type MarketplaceTemplate = {
  id: string;
  industrySlug: string;
  industryName: string;
  industryGroup?: string;
  industrySubcategories?: string[];
  name: string;
  description: string;
  style: string;
  layout: string;
  designKey: string;
  designConfig: DesignConfig;
  supportedPages?: string[];
  supportedFeatures: string[];
  sampleContent?: TemplateSampleContent;
  previewConfig?: {
    viewports: string[];
    demoMode: boolean;
    mobile: { width: number; height: number };
    tablet: { width: number; height: number };
  };
  access: "Free" | "Premium";
  minPlan: string;
  featured: boolean;
  status: string;
  version: number;
  previewImage: string | null;
  sortOrder: number;
};

export type TemplateBusiness = {
  name: string;
  slug?: string;
  description?: string | null;
  phone?: string | null;
  contactEmail?: string | null;
};

export type TemplateProduct = {
  id: number;
  name: string;
  category: string | null;
  price: string | number;
  images: string[];
  description?: string | null;
  salesCount?: number;
};
