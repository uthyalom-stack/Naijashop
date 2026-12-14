export type RequestedOrderLine = { productId: number; quantity: number };
export type OrderProductSnapshot = { id: number; name: string; sku: string | null; price: string; status: string; weightGrams: number };
export type OrderLineSnapshot = {
  productId: number;
  productName: string;
  sku: string | null;
  weightGrams: number;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
};

export function buildOrderLineSnapshots(
  products: OrderProductSnapshot[],
  requested: RequestedOrderLine[],
): { items: OrderLineSnapshot[]; subtotal: string } {
  if (!requested.length) throw new Error("An order must contain at least one product.");
  if (new Set(requested.map(item => item.productId)).size !== requested.length) {
    throw new Error("Each product may appear only once in an order.");
  }
  const byId = new Map(products.map(product => [product.id, product]));
  let subtotalCents = 0;
  const items = requested.map(line => {
    const product = byId.get(line.productId);
    if (!product) throw new Error("A selected product does not belong to this business or no longer exists.");
    if (product.status !== "active") throw new Error("Only active products can be added to an order.");
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 100000) {
      throw new Error("Product quantity must be a whole number between 1 and 100,000.");
    }
    const unitCents = Math.round(Number(product.price) * 100);
    if (!Number.isSafeInteger(unitCents) || unitCents < 0) throw new Error(`The saved price for ${product.name} is invalid.`);
    const lineCents = unitCents * line.quantity;
    if (!Number.isSafeInteger(lineCents)) throw new Error("The order total is too large.");
    subtotalCents += lineCents;
    return {
      productId: product.id, productName: product.name, sku: product.sku,
      weightGrams: product.weightGrams,
      unitPrice: (unitCents / 100).toFixed(2), quantity: line.quantity,
      lineTotal: (lineCents / 100).toFixed(2),
    };
  });
  if (!Number.isSafeInteger(subtotalCents)) throw new Error("The order total is too large.");
  return { items, subtotal: (subtotalCents / 100).toFixed(2) };
}
