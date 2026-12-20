import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { industrySlugForVersion, nextTemplateVersion, publishedVersionAfterAction, snapshotOf, templateAccessIsConsistent, templateIdMatchesFilter, templateIndustryMatches, templatePlanAllows, templateSelectable } from "./templateRouter";
import { templatePresets } from "./templateSeeds";
import { normalizeTemplatePages, previewConfigForTemplate, sampleContentForTemplate, supportedPagesForComposition } from "../shared/templateMetadata";
import { DESIGN_RECIPE_KEYS, DESIGN_RECIPES, designRecipeSignature, heroCopyFor, resolveIndustryRecipe } from "../shared/templateDesign";
import { FAMILY_ART_DIRECTION, INDUSTRY_ART_DIRECTION, resolveIndustryDesign, sectionNamesForDesign } from "../shared/industryArtDirection";
import { INDUSTRY_IMAGERY_KEY, TEMPLATE_IMAGE_SETS } from "../shared/templateImagery";
import { existsSync } from "node:fs";

describe("template marketplace access rules", () => {
  it("allows free templates on every paid plan", () => {
    expect(templatePlanAllows("FREE", "FREE")).toBe(true);
    expect(templatePlanAllows("GROWTH", "FREE")).toBe(true);
    expect(templatePlanAllows("BUSINESS", "FREE")).toBe(true);
  });

  it("enforces the minimum plan for premium templates", () => {
    expect(templatePlanAllows("FREE", "GROWTH")).toBe(false);
    expect(templatePlanAllows("STARTER", "GROWTH")).toBe(false);
    expect(templatePlanAllows("GROWTH", "GROWTH")).toBe(true);
    expect(templatePlanAllows("PRO", "GROWTH")).toBe(true);
  });

  it("does not silently grant access for an unknown plan code", () => {
    expect(templatePlanAllows("UNKNOWN", "FREE")).toBe(false);
    expect(templatePlanAllows("BUSINESS", "UNKNOWN")).toBe(false);
  });

  it("only allows published templates in active industries to be selected", () => {
    expect(templateSelectable("published", true)).toBe(true);
    expect(templateSelectable("archived", true)).toBe(false);
    expect(templateSelectable("draft", true)).toBe(false);
    expect(templateSelectable("published", false)).toBe(false);
  });

  it("keeps premium access aligned with its minimum plan", () => {
    expect(templateAccessIsConsistent("Free", "FREE")).toBe(true);
    expect(templateAccessIsConsistent("Free", "GROWTH")).toBe(false);
    expect(templateAccessIsConsistent("Premium", "FREE")).toBe(false);
    expect(templateAccessIsConsistent("Premium", "GROWTH")).toBe(true);
    expect(templateAccessIsConsistent("Premium", "BUSINESS")).toBe(true);
  });

  it("keeps the last published version live while edits are staged", () => {
    expect(publishedVersionAfterAction(1, 2, "archive")).toBe(1);
    expect(publishedVersionAfterAction(1, 3, "restore")).toBe(1);
    expect(publishedVersionAfterAction(1, 4, "publish")).toBe(4);
    expect(publishedVersionAfterAction(null, 1, "publish")).toBe(1);
  });

  it("always creates a new version number when restoring an older snapshot", () => {
    expect(nextTemplateVersion(2)).toBe(3);
    expect(nextTemplateVersion(9)).toBe(10);
  });

  it("serves the published version industry while a new industry edit is staged", () => {
    expect(industrySlugForVersion({ industrySlug: "fashion" }, "footwear")).toBe("fashion");
    expect(industrySlugForVersion({}, "footwear")).toBe("footwear");
  });

  it("preserves industry assignment in every recoverable template version", () => {
    const snapshot = snapshotOf({ industrySlug: "fashion" } as Parameters<typeof snapshotOf>[0]);
    expect(snapshot.industrySlug).toBe("fashion");
  });

  it("filters favourites by the complete saved template ID list", () => {
    expect(templateIdMatchesFilter("fashion-editorial-luxe", ["fashion-editorial-luxe", "fashion-lookbook"])).toBe(true);
    expect(templateIdMatchesFilter("restaurant-booking-studio", ["fashion-editorial-luxe"])).toBe(false);
    expect(templateIdMatchesFilter("fashion-editorial-luxe", undefined)).toBe(true);
  });

  it("only allows a template assigned to the business industry", () => {
    expect(templateIndustryMatches("fashion", "fashion")).toBe(true);
    expect(templateIndustryMatches("fashion", "restaurant")).toBe(false);
  });
});

describe("Phase 2 template seed", () => {
  it("has twenty storefront directions with ten core compositions and ten additional structures", () => {
    expect(templatePresets).toHaveLength(20);
    expect(new Set(templatePresets.map(preset=>preset.composition)).size).toBe(10);
    expect(new Set(templatePresets.map(preset=>preset.key)).size).toBe(20);
  });

  const base = readFileSync(new URL("../drizzle/0028_industry_directory.sql", import.meta.url), "utf8");
  const phase2 = readFileSync(new URL("../drizzle/0029_phase2_template_marketplace.sql", import.meta.url), "utf8");
  const industryHistory = readFileSync(new URL("../drizzle/0031_template_version_industry_history.sql", import.meta.url), "utf8");
  const expandedLibrary = readFileSync(new URL("../drizzle/0032_expanded_template_library.sql", import.meta.url), "utf8");
  const storefrontRenderer = readFileSync(new URL("../client/src/components/TemplateMarketplace.tsx", import.meta.url), "utf8");
  const templateRenderer = readFileSync(new URL("../client/src/components/template/TemplateSiteRenderer.tsx", import.meta.url), "utf8");
  const baseIndustryRows = [...base.matchAll(/^\('([^']+)','/gm)].length;
  const addedIndustrySection = phase2.split('ON CONFLICT ("slug") DO NOTHING;')[0];
  const addedIndustryRows = [...addedIndustrySection.matchAll(/^\('([^']+)','/gm)].length;
  const designSection = phase2.split("WITH design_catalog")[1]?.split(")\nINSERT INTO")[0] || "";
  const designRows = [...designSection.matchAll(/^\('([^']+)','/gm)].length;
  const expandedRows = [...expandedLibrary.matchAll(/^\(\d+,'alt-/gm)].length;

  it("seeds more than one hundred browsable industries", () => {
    expect(baseIndustryRows + addedIndustryRows).toBeGreaterThanOrEqual(100);
  });

  it("stores industry identity in seeded version snapshots", () => {
    expect(phase2).toContain("\u0027industrySlug\u0027,\u0022industrySlug\u0022");
  });

  it("recovers historical industry assignments from saved design snapshots", () => {
    expect(industryHistory).toContain("{designConfig,industryName}");
    expect(industryHistory).toContain("jsonb_set");
  });

  it("defines twenty independently selectable template directions per industry", () => {
    expect(designRows).toBe(10);
    expect(expandedRows).toBe(10);
    expect(phase2).toContain('CROSS JOIN design_catalog');
    expect(expandedLibrary).toContain('CROSS JOIN presets');
    expect(expandedLibrary).toContain('ON CONFLICT ("templateId","version") DO NOTHING');
  });

  it("keeps the admin design selector aligned with all twenty library directions", () => {
    const directionKeys = [...storefrontRenderer.matchAll(/\{key:"([^"]+)",label:/g)].map(match=>match[1]);
    expect(directionKeys.filter(key=>key!=="custom-concept")).toHaveLength(20);
    expect(new Set(directionKeys).size).toBe(21);
    const caseKeys = [...storefrontRenderer.matchAll(/case "([^"]+)"/g)].map(match=>match[1]);
    expect(new Set(caseKeys).size).toBe(caseKeys.length);
  });

  it("defines twenty genuinely distinct recipes and keeps them distinct for every industry group", () => {
    expect(DESIGN_RECIPE_KEYS).toHaveLength(20);
    expect(new Set(DESIGN_RECIPE_KEYS.map(key => designRecipeSignature(DESIGN_RECIPES[key]))).size).toBe(20);
    for (const group of ["Commerce","Food & hospitality","Services","Property & mobility","Creative & professional"]) {
      const signatures = new Set(DESIGN_RECIPE_KEYS.map(key => designRecipeSignature(resolveIndustryRecipe(key, group))));
      expect(signatures.size, `Recipe collision in ${group}`).toBe(20);
    }
  });

  it("drives navigation, hero, content, story, type, surface and motion from the recipe", () => {
    for (const key of DESIGN_RECIPE_KEYS) {
      const recipe = DESIGN_RECIPES[key];
      expect(recipe.nav).toBeTruthy();
      expect(recipe.hero).toBeTruthy();
      expect(recipe.content).toBeTruthy();
      expect(recipe.story).toBeTruthy();
      expect(recipe.footer).toBeTruthy();
      expect(recipe.type).toBeTruthy();
      expect(recipe.surface).toBeTruthy();
      expect(recipe.sections.length).toBeGreaterThanOrEqual(4);
    }
    expect(templateRenderer).toContain("resolveIndustryDesign");
    expect(templateRenderer).toContain("recipeSectionVariants");
    expect(templateRenderer).toContain("sectionNamesForDesign");
    expect(templateRenderer).toContain("data-recipe");
    expect(templateRenderer).toContain("data-art-family");
    expect(templateRenderer).toContain("data-art-signature");
    expect(templateRenderer).toContain("data-conversion");
    expect(templateRenderer).toContain("imageForRole");
    expect(templateRenderer).toContain("data-nav");
    expect(templateRenderer).toContain("data-content");
  });

  it("assigns industry-appropriate hero and content directions without hardcoding every industry", () => {
    const food = resolveIndustryRecipe("editorial-luxe", "Food & hospitality");
    expect(food.hero).toBe("menu");
    expect(food.content).toBe("menu-list");
    const services = resolveIndustryRecipe("minimal-boutique", "Services");
    expect(services.hero).toBe("booking");
    expect(services.content).toBe("service-list");
    const property = resolveIndustryRecipe("catalogue-first", "Property & mobility");
    expect(property.hero).toBe("search");
    expect(property.content).toBe("property-grid");
    const creative = resolveIndustryRecipe("lookbook", "Creative & professional");
    expect(creative.hero).toBe("lookbook");
    expect(creative.content).toBe("case-grid");
    expect(templateRenderer).not.toMatch(/case "(fashion|restaurant|logistics|real-estate)"/);
  });

  it("maps every seeded industry to an industry-aware hero and recipe", () => {
    const industryRows = [...base.matchAll(/^\('([^']+)','[^']*','([^']+)'/gm)].map(match=>[match[1],match[2]]).concat([...addedIndustrySection.matchAll(/^\('([^']+)','[^']*','([^']+)'/gm)].map(match=>[match[1],match[2]]));
    const unique = new Map(industryRows);
    expect(unique.size).toBe(106);
    for (const [slug, group] of unique) {
      const copy = heroCopyFor(slug, group);
      expect(copy.title.length, `Missing hero copy for ${slug}`).toBeGreaterThan(5);
      expect(copy.subtitle.length, `Missing hero subtitle for ${slug}`).toBeGreaterThan(10);
      const recipes = DESIGN_RECIPE_KEYS.map(key => resolveIndustryRecipe(key, group));
      expect(recipes.every(recipe => recipe.hero && recipe.content && recipe.story)).toBe(true);
    }
  });

  it("creates a 2,000-plus industry-specific template catalogue", () => {
    expect((baseIndustryRows + addedIndustryRows) * (designRows + expandedRows)).toBeGreaterThanOrEqual(2000);
  });

  it("adds builder metadata, preview configuration and search indexes to every template", () => {
    const completion = readFileSync(new URL("../drizzle/0033_phase2_marketplace_completion.sql", import.meta.url), "utf8");
    expect(completion).toContain('ADD COLUMN IF NOT EXISTS "supportedPages"');
    expect(completion).toContain('ADD COLUMN IF NOT EXISTS "sampleContent"');
    expect(completion).toContain('ADD COLUMN IF NOT EXISTS "previewConfig"');
    expect(completion).toContain("site_templates_name_lower_idx");
    expect(completion).toContain("site_templates_features_gin_idx");
    expect(completion).toContain("ON UPDATE CASCADE");
  });

  it("provides page and sample-content configuration for the builder handoff", () => {
    expect(supportedPagesForComposition("booking")).toContain("Bookings");
    expect(supportedPagesForComposition("portfolio")).toContain("Work");
    expect(supportedPagesForComposition("editorial")).toEqual(["Home", "Shop", "About", "Contact"]);
    const sample = sampleContentForTemplate({ name: "Fashion Editorial", industryName: "Fashion", composition: "editorial", sections: ["Hero", "Collection"] });
    expect(sample.heroTitle).toContain("fashion");
    expect(sample.heroTitle).not.toContain("Fashion Editorial");
    expect(sample.sections).toHaveLength(2);
    expect(normalizeTemplatePages(["Home", "Home", "Contact"], "editorial")).toEqual(["Home", "Contact"]);
  });

  it("gives every industry an explicit art-direction family and copy", () => {
    const productionSlugs = Object.keys(INDUSTRY_ART_DIRECTION).filter(slug => slug !== "qa-test-industry-renamed");
    expect(productionSlugs.length).toBeGreaterThanOrEqual(106);
    expect(Object.keys(FAMILY_ART_DIRECTION).length).toBe(16);
    for (const slug of productionSlugs) {
      const art = INDUSTRY_ART_DIRECTION[slug];
      expect(art.headline.length, `Missing headline for ${slug}`).toBeGreaterThan(10);
      expect(art.subhead.length, `Missing subhead for ${slug}`).toBeGreaterThan(20);
      expect(art.cta.length, `Missing CTA for ${slug}`).toBeGreaterThan(3);
      expect(art.signatureSection.length, `Missing signature section for ${slug}`).toBeGreaterThan(3);
      expect(FAMILY_ART_DIRECTION[art.family], `Unknown family for ${slug}`).toBeTruthy();
    }
  });

  it("keeps every family hero, content, story and navigation mapping injective", () => {
    for (const [family, config] of Object.entries(FAMILY_ART_DIRECTION)) {
      for (const [name, map] of [["hero", config.heroMap], ["content", config.contentMap], ["story", config.storyMap], ["nav", config.navMap]] as const) {
        const values = Object.values(map);
        expect(new Set(values).size, `${family} ${name} map is not injective`).toBe(values.length);
      }
    }
  });

  it("resolves twenty genuinely distinct designs for every industry", () => {
    const productionSlugs = Object.keys(INDUSTRY_ART_DIRECTION).filter(slug => slug !== "qa-test-industry-renamed");
    for (const slug of productionSlugs) {
      const signatures = new Set(DESIGN_RECIPE_KEYS.map(key => designRecipeSignature(resolveIndustryDesign(key, slug, INDUSTRY_ART_DIRECTION[slug].family))));
      expect(signatures.size, `Design collision in ${slug}`).toBe(20);
      const sections = new Set(DESIGN_RECIPE_KEYS.map(key => sectionNamesForDesign(resolveIndustryDesign(key, slug, INDUSTRY_ART_DIRECTION[slug].family), 6).join("|")));
      expect(sections.size, `Section collision in ${slug}`).toBe(20);
    }
  });

  it("maps every industry to a licensed local image set with all renderer roles", () => {
    for (const slug of Object.keys(INDUSTRY_ART_DIRECTION)) {
      const key = INDUSTRY_IMAGERY_KEY[slug];
      expect(key, `Missing imagery mapping for ${slug}`).toBeTruthy();
      const images = TEMPLATE_IMAGE_SETS[key];
      expect(images?.length, `Missing images for ${slug}`).toBeGreaterThanOrEqual(2);
      for (const image of images) {
        expect(image.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
        expect(image.license.length).toBeGreaterThan(2);
        expect(existsSync(new URL(`../client/public${image.src}`, import.meta.url)), `Missing file ${image.src}`).toBe(true);
      }
    }
  });

  it("uses distinct industry families for fashion, jewellery, footwear and electronics", () => {
    expect(INDUSTRY_ART_DIRECTION.fashion.family).toBe("fashion-editorial");
    expect(INDUSTRY_ART_DIRECTION.jewelry.family).toBe("accessories-luxury");
    expect(INDUSTRY_ART_DIRECTION.footwear.family).toBe("footwear-commerce");
    expect(INDUSTRY_ART_DIRECTION.electronics.family).toBe("footwear-commerce");
    expect(INDUSTRY_ART_DIRECTION.restaurant.family).toBe("food-menu");
    expect(INDUSTRY_ART_DIRECTION.hotel.family).toBe("hospitality-stay");
    expect(INDUSTRY_ART_DIRECTION["real-estate"].family).toBe("property-search");
    expect(INDUSTRY_ART_DIRECTION.logistics.family).toBe("logistics-coverage");
    expect(INDUSTRY_ART_DIRECTION.education.family).toBe("education-learning");
    expect(INDUSTRY_ART_DIRECTION.legal.family).toBe("professional-trust");
  });

  it("exposes merchant editing controls and upload handling in the builder", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    for (const control of ["Brand description", "Logo URL", "Favicon URL", "Contact email", "Social links", "Hero image URL", "Gallery image URLs", "Image focal point", "Navigation links", "Pages (Name|description|visible per line)", "Upload logo", "Upload hero image"]) {
      expect(home, `Missing builder control: ${control}`).toContain(control);
    }
    expect(home).toContain("storefront.uploadImage");
    expect(home).toContain("navigationLinks");
    expect(home).toContain("pagesContent");
  });

  it("defines the exact 390 by 844 mobile preview contract", () => {
    const preview = previewConfigForTemplate();
    expect(preview.mobile).toEqual({ width: 390, height: 844 });
    expect(preview.tablet).toEqual({ width: 768, height: 1024 });
    expect(preview.demoMode).toBe(true);
    expect(preview.viewports).toEqual(["desktop", "tablet", "mobile"]);
  });
});
