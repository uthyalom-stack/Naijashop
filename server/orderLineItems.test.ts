import { describe, expect, it } from "vitest";
import { buildOrderLineSnapshots } from "./orderLineItems";

const products = [
  { id: 1, name: "Atlas Runner", sku: "ATR-01", price: "68500.00", status: "active", weightGrams: 800, options: [{ name: "Color", values: ["Onyx", "Bone"] }, { name: "Size", values: ["40", "41"] }] },
  { id: 2, name: "Transit Socks", sku: null, price: "9500.50", status: "active", weightGrams: 100, options: [] },
];

describe("buildOrderLineSnapshots", () => {
  it("uses saved product prices and calculates exact decimal totals", () => {
    const result = buildOrderLineSnapshots(products, [
      { productId: 1, quantity: 2, options: { Color: "Onyx", Size: "41" } },
      { productId: 2, quantity: 3 },
    ]);
    expect(result.subtotal).toBe("165501.50");
    expect(result.items).toEqual([
      { productId: 1, productName: "Atlas Runner", sku: "ATR-01", weightGrams: 800, unitPrice: "68500.00", quantity: 2, lineTotal: "137000.00", options: { Color: "Onyx", Size: "41" } },
      { productId: 2, productName: "Transit Socks", sku: null, weightGrams: 100, unitPrice: "9500.50", quantity: 3, lineTotal: "28501.50", options: null },
    ]);
  });

  it("rejects products that are not in the tenant's fetched catalogue", () => {
    expect(() => buildOrderLineSnapshots(products, [{ productId: 99, quantity: 1 }]))
      .toThrow("does not belong to this business");
  });

  it("rejects archived products and invalid quantities", () => {
    expect(() => buildOrderLineSnapshots([{ ...products[0], status: "archived" }], [{ productId: 1, quantity: 1, options: { Color: "Onyx", Size: "40" } }]))
      .toThrow("Only active products");
    expect(() => buildOrderLineSnapshots(products, [{ productId: 2, quantity: 0 }]))
      .toThrow("quantity must be a whole number");
  });

  it("requires valid option selections and preserves them in the order snapshot", () => {
    expect(() => buildOrderLineSnapshots(products, [{ productId: 1, quantity: 1 }]))
      .toThrow("Choose a valid Color option");
    expect(() => buildOrderLineSnapshots(products, [{ productId: 1, quantity: 1, options: { Color: "Red", Size: "41" } }]))
      .toThrow("Choose a valid Color option");
    const result = buildOrderLineSnapshots(products, [{ productId: 1, quantity: 1, options: { Color: "Bone", Size: "40" } }]);
    expect(result.items[0].options).toEqual({ Color: "Bone", Size: "40" });
  });

  it("allows different option combinations but rejects duplicate identical combinations", () => {
    const result = buildOrderLineSnapshots(products, [
      { productId: 1, quantity: 1, options: { Color: "Onyx", Size: "40" } },
      { productId: 1, quantity: 2, options: { Color: "Bone", Size: "41" } },
    ]);
    expect(result.subtotal).toBe("205500.00");
    expect(() => buildOrderLineSnapshots(products, [
      { productId: 1, quantity: 1, options: { Color: "Onyx", Size: "40" } },
      { productId: 1, quantity: 2, options: { Size: "40", Color: "Onyx" } },
    ])).toThrow("option combination may appear only once");
  });
});
