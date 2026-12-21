import { describe, expect, it } from "vitest";
import { findIndustryModule, resolveIndustryModule, resolveIndustryModules } from "../shared/industryModules";

const industry = (slug: string, name: string, group: string, modules: string[]) => ({ slug, name, group, modules });

describe("industry module registry", () => {
  it("gives restaurants menus, orders and reservations distinct workflows", () => {
    const modules = resolveIndustryModules(industry("restaurant", "Food and restaurants", "Food & hospitality", ["Menus", "Orders", "Reservations"]));
    expect(modules.map(module => [module.label, module.kind])).toEqual([
      ["Menus", "catalogue"],
      ["Orders", "orders"],
      ["Reservations", "appointments"],
    ]);
    expect(modules.every(module => module.statuses.length > 0)).toBe(true);
  });

  it("maps team and staff to the staff workspace with working hours", () => {
    const modules = resolveIndustryModules(industry("restaurant", "Food and restaurants", "Food & hospitality", ["Team and staff"]));
    expect(modules[0].kind).toBe("staff");
    expect(modules[0].key).toBe("staff-availability");
  });

  it("gives property listings the fields a real estate agent needs", () => {
    const module = resolveIndustryModule("Property listings");
    expect(module.kind).toBe("records");
    expect(module.recordType).toBe("property");
    expect(module.fields.map(field => field.key)).toEqual(expect.arrayContaining([
      "listingType", "address", "bedrooms", "bathrooms", "sizeSqm", "features", "agentName",
    ]));
    expect(module.statuses.map(status => status.value)).toEqual(expect.arrayContaining(["available", "under_offer", "sold", "rented"]));
  });

  it("keeps salon appointments and service menus separate", () => {
    const modules = resolveIndustryModules(industry("salon", "Barbershops and salons", "Services", ["Appointments", "Staff availability", "Service menu"]));
    const byLabel = Object.fromEntries(modules.map(module => [module.label, module]));
    expect(byLabel.Appointments.kind).toBe("appointments");
    expect(byLabel["Service menu"].kind).toBe("services");
  });

  it("uses a safe record definition for a new module label", () => {
    const module = resolveIndustryModule("Equipment maintenance log");
    expect(module.key).toBe("equipment-maintenance-log");
    expect(module.kind).toBe("records");
    expect(module.statuses.length).toBeGreaterThan(0);
    expect(module.fields.length).toBeGreaterThan(0);
  });

  it("returns unique module keys and finds a module by key", () => {
    const source = industry("hotel", "Hotels and hospitality", "Food & hospitality", ["Rooms", "Availability", "Reservations", "Rooms"]);
    const modules = resolveIndustryModules(source);
    expect(new Set(modules.map(module => module.key)).size).toBe(modules.length);
    expect(findIndustryModule(source, "reservations")?.label).toBe("Reservations");
    expect(findIndustryModule(source, "unknown-module")).toBeNull();
  });
});
