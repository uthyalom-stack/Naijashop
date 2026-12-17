import { describe, expect, it } from "vitest";
import { canManageBusinessTeam, canWriteBusinessRole } from "./platformRouter";

describe("business workspace roles", () => {
  it("keeps viewers read-only", () => {
    expect(canWriteBusinessRole("viewer")).toBe(false);
    expect(canWriteBusinessRole("staff")).toBe(true);
    expect(canWriteBusinessRole("manager")).toBe(true);
  });

  it("limits team administration to administrators and managers", () => {
    expect(canManageBusinessTeam("viewer")).toBe(false);
    expect(canManageBusinessTeam("staff")).toBe(false);
    expect(canManageBusinessTeam("manager")).toBe(true);
    expect(canManageBusinessTeam("admin")).toBe(true);
  });
});
