import { defaultStorefrontDocument, type StorefrontDocument, type StorefrontTheme } from "../shared/storefrontContent";
import { storefrontDesignFor, type StorefrontDesign } from "../shared/storefrontDesign";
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

function fontFamilyFor(design: StorefrontDesign): StorefrontTheme["fontFamily"] {
  if (design.type === "serif-editorial" || design.type === "serif-classic") return "serif";
  if (design.type === "display-bold" || design.type === "condensed") return "display";
  return "sans";
}

function headerStyleFor(design: StorefrontDesign): NonNullable<StorefrontConfig["header"]>["style"] {
  if (design.nav === "centered") return "centered";
  if (design.nav === "utility") return "utility";
  if (design.nav === "overlay") return "overlay";
  if (design.nav === "split" || design.nav === "sidebar" || design.nav === "pill") return "split";
  return "minimal";
}

function footerStyleFor(design: StorefrontDesign): NonNullable<StorefrontConfig["footer"]>["style"] {
  return design.footer === "compact" || design.footer === "columns" || design.footer === "statement"
    ? design.footer
    : "editorial";
}

/**
 * Theme and chrome defaults derived from the selected template recipe. Merchant
 * overrides in `config.theme`, `config.header` and `config.footer` always win,
 * so this only seeds a new website with the design the merchant selected.
 */
function designDefaults(config: StorefrontConfig): {
  design: StorefrontDesign | null;
  theme: Partial<StorefrontTheme>;
  headerStyle: NonNullable<StorefrontConfig["header"]>["style"];
  footerStyle: NonNullable<StorefrontConfig["footer"]>["style"];
} {
  const snapshot = config.templateSnapshot;
  const design = snapshot?.designKey || config.designRecipe
    ? storefrontDesignFor({
      designKey: snapshot?.designKey ?? config.designRecipe ?? null,
      industrySlug: snapshot?.industrySlug ?? null,
      industryGroup: snapshot?.industryGroup ?? null,
    })
    : null;
  if (!design) {
    return { design: null, theme: {}, headerStyle: "minimal", footerStyle: "editorial" };
  }
  const palette = snapshot?.designConfig?.palette?.length === 4 ? snapshot.designConfig.palette : [];
  return {
    design,
    theme: {
      ...(palette.length === 4
        ? {
          inkColor: palette[0], softColor: palette[1], accentColor: palette[2], paperColor: palette[3],
          primaryColor: palette[0],
        }
        : {}),
      fontFamily: fontFamilyFor(design),
      headingFont: fontFamilyFor(design),
      radius: design.density === "dense" ? 2 : design.density === "airy" ? 8 : 4,
      sectionSpacing: design.density === "dense" ? 0 : design.density === "airy" ? 2 : 1,
    },
    headerStyle: headerStyleFor(design),
    footerStyle: footerStyleFor(design),
  };
}

export function documentForConfig(config: StorefrontConfig, input: {
  businessName: string;
  industryName: string;
  industryGroup: string;
  description?: string | null;
}): StorefrontDocument {
  const document = defaultStorefrontDocument({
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
  const defaults = designDefaults(config);
  return {
    ...document,
    theme: { ...document.theme, ...defaults.theme },
    header: { ...document.header, style: defaults.headerStyle },
    footer: { ...document.footer, style: defaults.footerStyle },
  };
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
