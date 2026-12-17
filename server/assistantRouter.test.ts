import { describe, expect, it } from "vitest";
import { startOfLocalDay } from "./assistantRouter";

describe("assistant local-time reporting boundaries", () => {
  it("calculates Lagos day boundaries using Nigeria time", () => {
    const now = new Date("2026-12-14T12:00:00.000Z");
    expect(startOfLocalDay(now, "Africa/Lagos").toISOString()).toBe("2026-12-13T23:00:00.000Z");
    expect(startOfLocalDay(now, "Africa/Lagos", 1).toISOString()).toBe("2026-12-14T23:00:00.000Z");
  });

  it("handles timezones with negative UTC offsets", () => {
    const now = new Date("2026-12-14T12:00:00.000Z");
    expect(startOfLocalDay(now, "America/New_York").toISOString()).toBe("2026-12-14T05:00:00.000Z");
  });
});
