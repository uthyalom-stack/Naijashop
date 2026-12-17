import { describe, expect, it } from "vitest";
import { assertActiveIndustry } from "./industryRouter";

function fakeDb(rows: Array<{ subcategories: string[] }>) {
  return {
    select: () => ({
      from: () => ({
        where: () => ({
          limit: async () => rows,
        }),
      }),
    }),
  } as never;
}

describe("industry directory validation", () => {
  it("accepts an active industry and one of its business types", async () => {
    await expect(assertActiveIndustry(fakeDb([{ subcategories: ["Ready-to-wear", "Streetwear"] }]), "fashion", "Streetwear")).resolves.toBeUndefined();
  });

  it("rejects an unknown or inactive industry", async () => {
    await expect(assertActiveIndustry(fakeDb([]), "unknown-industry", "General")).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Choose an active business category from the industry directory.",
    });
  });

  it("rejects a business type that does not belong to the selected industry", async () => {
    await expect(assertActiveIndustry(fakeDb([{ subcategories: ["Ready-to-wear", "Streetwear"] }]), "fashion", "Car dealership")).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Choose a business type that belongs to the selected category.",
    });
  });

  it("allows an industry without a specific business type", async () => {
    await expect(assertActiveIndustry(fakeDb([{ subcategories: ["Ready-to-wear"] }]), "fashion")).resolves.toBeUndefined();
  });
});
