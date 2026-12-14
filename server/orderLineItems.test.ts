import { describe, expect, it } from "vitest";
import { buildOrderLineSnapshots } from "./orderLineItems";

const products = [
  { id: 1, name: "Atlas Runner", sku: "ATR-01", price: "68500.00", status: "active", weightGrams: 800 },
  { id: 2, name: "Transit Socks", sku: null, price: "9500.50", status: "active", weightGrams: 100 },
];

describe("buildOrderLineSnapshots", () => {
  it("uses saved product prices and calculates exact decimal totals", () => {
    const result = buildOrderLineSnapshots(products, [
      { productId: 1, quantity: 2 },
      { productId: 2, quantity: 3 },
    ]);
    expect(result.subtotal).toBe("165501.50");
    expect(result.items).toEqual([
      { productId: 1, productName: "Atlas Runner", sku: "ATR-01", weightGrams: 800, unitPrice: "68500.00", quantity: 2, lineTotal: "137000.00" },
      { productId: 2, productName: "Transit Socks", sku: null, weightGrams: 100, unitPrice: "9500.50", quantity: 3, lineTotal: "28501.50" },
    ]);
  });

  it("rejects products that are not in the tenant's fetched catalogue", () => {
    expect(() => buildOrderLineSnapshots(products, [{ productId: 99, quantity: 1 }]))
      .toThrow("does not belong to this business");
  });

  it("rejects archived products and invalid quantities", () => {
    expect(() => buildOrderLineSnapshots([{ ...products[0], status: "archived" }], [{ productId: 1, quantity: 1 }]))
      .toThrow("Only active products");
    expect(() => buildOrderLineSnapshots(products, [{ productId: 1, quantity: 0 }]))
      .toThrow("quantity must be a whole number");
  });

  it("rejects duplicate products instead of silently double-counting", () => {
    expect(() => buildOrderLineSnapshots(products, [
      { productId: 1, quantity: 1 }, { productId: 1, quantity: 2 },
    ])).toThrow("Each product may appear only once");
  });
});
