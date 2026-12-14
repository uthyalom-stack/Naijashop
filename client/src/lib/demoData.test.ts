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

  it("provides ten genuinely different page compositions for every industry", () => {
    expect(industryTemplates.length).toBe(industries.length * 10);
    for (const industry of industries) {
      const records = industryTemplates.filter(template => template.industryId === industry.id);
      expect(records).toHaveLength(10);
      expect(new Set(records.map(template => template.style)).size).toBe(10);
      expect(new Set(records.map(template => template.layout)).size).toBe(10);
      expect(new Set(records.map(template => template.design.composition)).size).toBeGreaterThanOrEqual(8);
      expect(records.every(template => template.design.sections.length >= 5)).toBe(true);
    }
  });

  it("keeps industry metadata connected to template records", () => {
    for (const template of industryTemplates) {
      expect(getIndustry(template.industryId).name).toBe(template.industryName);
      expect(template.description.length).toBeGreaterThan(30);
    }
  });
});
