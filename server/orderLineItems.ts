export type ProductOptionGroup = { name: string; values: string[] };
export type RequestedOrderLine = { productId: number; quantity: number; options?: Record<string, string> };
export type OrderProductSnapshot = {
  id: number; name: string; sku: string | null; price: string; status: string;
  options?: ProductOptionGroup[] | null;
  weightGrams: number;
};
export type OrderLineSnapshot = {
  productId: number;
  productName: string;
  sku: string | null;
  unitPrice: string;
  quantity: number;
  weightGrams: number;
  lineTotal: string;
  options: Record<string, string> | null;
};

const optionKey = (options?: Record<string, string>) => JSON.stringify(
  Object.entries(options ?? {}).sort(([a], [b]) => a.localeCompare(b)),
);

export function buildOrderLineSnapshots(
  products: OrderProductSnapshot[],
  requested: RequestedOrderLine[],
): { items: OrderLineSnapshot[]; subtotal: string } {
  if (!requested.length) throw new Error("An order must contain at least one product.");
  const lineKeys = requested.map(item => item.productId + ":" + optionKey(item.options));
  if (new Set(lineKeys).size !== lineKeys.length) {
    throw new Error("Each product and option combination may appear only once in an order.");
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
    const groups = product.options ?? [];
    const selected = line.options ?? {};
    const allowedNames = new Set(groups.map(group => group.name));
    if (Object.keys(selected).some(name => !allowedNames.has(name))) {
      throw new Error("The selected options are not available for " + product.name + ".");
    }
    for (const group of groups) {
      const value = selected[group.name];
      if (!value || !group.values.includes(value)) {
        throw new Error("Choose a valid " + group.name + " option for " + product.name + ".");
      }
    }
    if (Object.keys(selected).length !== groups.length) {
      throw new Error("The selected product options are incomplete.");
    }
    const unitCents = Math.round(Number(product.price) * 100);
    if (!Number.isSafeInteger(unitCents) || unitCents < 0) throw new Error("The saved price for " + product.name + " is invalid.");
    const lineCents = unitCents * line.quantity;
    if (!Number.isSafeInteger(lineCents)) throw new Error("The order total is too large.");
    subtotalCents += lineCents;
    return {
      productId: product.id, productName: product.name, sku: product.sku,
      weightGrams: product.weightGrams,
      unitPrice: (unitCents / 100).toFixed(2), quantity: line.quantity,
      lineTotal: (lineCents / 100).toFixed(2),
      options: Object.keys(selected).length ? selected : null,
    };
  });
  if (!Number.isSafeInteger(subtotalCents)) throw new Error("The order total is too large.");
  return { items, subtotal: (subtotalCents / 100).toFixed(2) };
}
