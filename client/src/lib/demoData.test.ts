import { describe, expect, it } from "vitest";
import { getIndustry, industries, industryTemplates } from "./demoData";

describe("multi-industry catalog", () => {
  it("includes every requested industry plus an Other Business option", () => {
    expect(industries.length).toBeGreaterThanOrEqual(100);
    expect(industries.map(industry => industry.id)).toContain("other");
    expect(industries.map(industry => industry.id)).toContain("restaurant");
    expect(industries.map(industry => industry.id)).toContain("real-estate");
    expect(industries.map(industry => industry.id)).toContain("consulting");
  });

  it("generates ten distinct style records for every industry", () => {
    expect(industryTemplates.length).toBe(industries.length * 10);
    for (const industry of industries) {
      const records = industryTemplates.filter(template => template.industryId === industry.id);
      expect(records).toHaveLength(10);
      expect(new Set(records.map(template => template.style)).size).toBe(10);
      expect(new Set(records.map(template => template.layout)).size).toBe(10);
    }
  });

  it("keeps industry metadata connected to template records", () => {
    for (const template of industryTemplates) {
      expect(getIndustry(template.industryId).name).toBe(template.industryName);
      expect(template.description.length).toBeGreaterThan(30);
      expect(template.supportedFeatures.length).toBeGreaterThan(0);
      expect(["Free", "Premium"]).toContain(template.access);
      expect(template.plans.length).toBeGreaterThan(0);
      expect(template.version).toBeGreaterThanOrEqual(1);
    }
  });

  it("meets the large marketplace scale target", () => {
    expect(industryTemplates.length).toBeGreaterThanOrEqual(1000);
  });
});
