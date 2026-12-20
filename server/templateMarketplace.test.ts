import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { industrySlugForVersion, nextTemplateVersion, publishedVersionAfterAction, snapshotOf, templateAccessIsConsistent, templateIdMatchesFilter, templateIndustryMatches, templatePlanAllows, templateSelectable } from "./templateRouter";
import { templatePresets } from "./templateSeeds";
import { normalizeTemplatePages, previewConfigForTemplate, sampleContentForTemplate, supportedPagesForComposition } from "../shared/templateMetadata";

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

  it("renders a dedicated section architecture for each additional template direction", () => {
    const additional = templatePresets.filter(preset=>preset.key.startsWith("alt-"));
    expect(additional).toHaveLength(10);
    for (const preset of additional) {
      expect(storefrontRenderer).toContain(`case "${preset.key}"`);
      expect(storefrontRenderer).toContain("ns-alternate-experience");
    }
  });

  it("maps every seeded industry to an industry-aware storefront experience", () => {
    const industryRows = [...base.matchAll(/^\('([^']+)','/gm)].map(match=>match[1]).concat([...addedIndustrySection.matchAll(/^\('([^']+)','/gm)].map(match=>match[1]));
    const uniqueSlugs = [...new Set(industryRows)];
    expect(uniqueSlugs).toHaveLength(106);
    for (const slug of uniqueSlugs) {
      expect(storefrontRenderer.includes(`case "${slug}"`) || storefrontRenderer.includes(`"${slug}":{title:`), `Missing storefront experience for ${slug}`).toBe(true);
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
    expect(sample.heroTitle).toContain("Fashion Editorial");
    expect(sample.sections).toHaveLength(2);
    expect(normalizeTemplatePages(["Home", "Home", "Contact"], "editorial")).toEqual(["Home", "Contact"]);
  });

  it("defines the exact 390 by 844 mobile preview contract", () => {
    const preview = previewConfigForTemplate();
    expect(preview.mobile).toEqual({ width: 390, height: 844 });
    expect(preview.tablet).toEqual({ width: 768, height: 1024 });
    expect(preview.demoMode).toBe(true);
    expect(preview.viewports).toEqual(["desktop", "tablet", "mobile"]);
  });
});
