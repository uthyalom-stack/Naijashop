export type ShipbubbleAddressInput = {
  name: string;
  email: string;
  phone: string;
  address: string;
};
export type ShipbubbleValidatedAddress = ShipbubbleAddressInput & {
  address_code: number;
  formatted_address: string;
  country: string;
  city: string;
  state: string;
  postal_code?: string;
  latitude?: number;
  longitude?: number;
};
export type ShipbubbleCategory = { category_id: number; category: string };
export type ShipbubbleBox = {
  box_size_id: number; name: string; height: number; width: number; length: number; max_weight: number;
};
export type ShipbubbleCourierRate = {
  courier_id: string | number;
  courier_name: string;
  service_code: string;
  service_type: "pickup" | "dropoff";
  rate_card_amount: number;
  total: number;
  currency: string;
  pickup_eta?: string;
  delivery_eta?: string;
  tracking_level?: number;
  is_cod_available?: boolean;
};
export type ShipbubbleRateResult = {
  request_token: string;
  couriers: ShipbubbleCourierRate[];
};
export type ShipbubbleLabelResult = {
  order_id: string;
  status: string;
  courier?: { name?: string; tracking_code?: string };
  payment?: { shipping_fee?: number; status?: string; currency?: string };
  tracking_url?: string;
  waybill_document?: string | null;
};

type Envelope<T> = { status: "success" | "failed"; message?: string; data?: T; errors?: string[] };

async function request<T>(apiKey: string, path: string, body?: Record<string, unknown>): Promise<T> {
  const response = await fetch("https://api.shipbubble.com/v1" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json", Accept: "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(20_000),
  });
  const payload = await response.json().catch(() => null) as Envelope<T> | null;
  if (!response.ok || payload?.status !== "success" || payload.data === undefined) {
    const detail = payload?.errors?.filter(Boolean).join(" ") || payload?.message;
    throw new Error(detail || "Shipbubble request failed with HTTP " + response.status + ".");
  }
  return payload.data;
}

export function validateShipbubbleAddress(apiKey: string, address: ShipbubbleAddressInput) {
  return request<ShipbubbleValidatedAddress>(apiKey, "/shipping/address/validate", address);
}

export function getShipbubbleCategories(apiKey: string) {
  return request<ShipbubbleCategory[]>(apiKey, "/shipping/labels/categories");
}

export function getShipbubbleBoxes(apiKey: string) {
  return request<ShipbubbleBox[]>(apiKey, "/shipping/labels/boxes");
}

export function requestShipbubbleRates(apiKey: string, input: {
  senderAddressCode: number;
  receiverAddressCode: number;
  pickupDate: string;
  categoryId: number;
  packageItems: Array<{ name: string; description: string; unit_weight: string; unit_amount: string; quantity: string }>;
  dimension: { length: number; width: number; height: number };
  deliveryInstructions?: string;
}) {
  return request<ShipbubbleRateResult>(apiKey, "/shipping/fetch_rates", {
    sender_address_code: input.senderAddressCode,
    reciever_address_code: input.receiverAddressCode,
    pickup_date: input.pickupDate,
    category_id: input.categoryId,
    package_items: input.packageItems,
    package_dimension: input.dimension,
    ...(input.deliveryInstructions ? { delivery_instructions: input.deliveryInstructions } : {}),
  });
}

export function createShipbubbleLabel(apiKey: string, input: {
  requestToken: string;
  serviceCode: string;
  courierId: string;
}) {
  return request<ShipbubbleLabelResult>(apiKey, "/shipping/labels", {
    request_token: input.requestToken,
    service_code: input.serviceCode,
    courier_id: input.courierId,
  });
}

export function getShipbubbleLabels(apiKey: string, page = 1, perPage = 50) {
  return request<{ results: Array<ShipbubbleLabelResult & { events?: Array<{ status: string; datetime: string; location?: string; message?: string }> }>; pagination?: { next?: number | null; current?: number; total?: number } }>(
    apiKey, "/shipping/labels?Page=" + page + "&PerPage=" + perPage,
  );
}

export function getLagosPickupDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const date = new Date(Date.UTC(Number(values.year), Number(values.month) - 1, Number(values.day) + (Number(values.hour) >= 18 ? 1 : 0)));
  return date.toISOString().slice(0, 10);
}

export function buildShipbubblePackageItems(items: Array<{
  name: string; description?: string | null; price: string; weightGrams: number; quantity: number;
}>) {
  return items.map(item => {
    if (!Number.isInteger(item.weightGrams) || item.weightGrams < 1 || !Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Every package item must have a valid weight and quantity.");
    }
    return {
      name: item.name,
      description: (item.description || item.name).slice(0, 500),
      unit_weight: (item.weightGrams / 1000).toFixed(3),
      unit_amount: item.price,
      quantity: String(item.quantity),
    };
  });
}
