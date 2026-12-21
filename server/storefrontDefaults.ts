import { defaultStorefrontDocument, type StorefrontDocument } from "../shared/storefrontContent";
import type { StorefrontConfig } from "../drizzle/schema";

export function defaultStorefrontConfig(name: string): StorefrontConfig {
  return {
    templateId: null,
    templateVersion: null,
    templateSnapshot: null,
    pages: [],
    sections: [],
    hiddenSections: [],
    sectionStyles: {},
    designRecipe: null,
    fontFamily: "sans",
    heroLayout: "split",
    showAnnouncement: true,
    showProducts: true,
    showAbout: true,
    showContact: true,
    ctaLabel: "Explore products",
    footerNote: "Orders are managed directly by this business.",
    description: `Discover products and collections from ${name}.`,
    heroTitle: name,
    heroSubtitle: "Explore the latest collection and place an order directly with the business.",
    announcement: "Welcome to our store",
    primaryColor: "#F05D45",
    accentColor: "#1E3A32",
    heroImageUrl: null,
    logoUrl: null,
    aboutTitle: `About ${name}`,
    aboutBody: `Thank you for supporting ${name}. Contact the business for product questions, fulfilment and delivery details.`,
  };
}

export function documentForConfig(config: StorefrontConfig, input: {
  businessName: string;
  industryName: string;
  industryGroup: string;
  description?: string | null;
}): StorefrontDocument {
  return defaultStorefrontDocument({
    businessName: input.businessName,
    industryName: input.industryName,
    industryGroup: input.industryGroup,
    primaryColor: config.primaryColor,
    accentColor: config.accentColor,
    fontFamily: config.fontFamily ?? "sans",
    announcement: config.announcement,
    description: input.description || config.description,
    logoUrl: config.logoUrl,
    heroImageUrl: config.heroImageUrl,
  });
}

export function hydrateStorefrontConfig(config: StorefrontConfig, input: {
  businessName: string;
  industryName: string;
  industryGroup: string;
  description?: string | null;
}): StorefrontConfig {
  const document = documentForConfig(config, input);
  return {
    ...config,
    theme: { ...document.theme, ...(config.theme ?? {}) },
    header: { ...document.header, ...(config.header ?? {}) },
    footer: { ...document.footer, ...(config.footer ?? {}) },
    seo: { ...document.seo, ...(config.seo ?? {}) },
    domain: { ...document.domain, ...(config.domain ?? {}) },
  };
}
