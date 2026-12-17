type ShipbubbleEnvelope<T> = { status?: string; message?: string; data?: T };
async function shipbubbleRequest<T>(path: string, body?: Record<string, unknown>): Promise<T> {
  const key = process.env.SHIPBUBBLE_API_KEY;
  if (!key) throw new Error("Shipbubble is not configured. Set SHIPBUBBLE_API_KEY on the server.");
  const response = await fetch(`https://api.shipbubble.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await response.json().catch(() => null) as ShipbubbleEnvelope<T> | null;
  if (!response.ok || payload?.status !== "success" || payload.data == null) {
    throw new Error(payload?.message || `Shipbubble request failed (${response.status}).`);
  }
  return payload.data;
}

export type ShipbubbleAddress = {
  name: string; email: string; phone: string; address: string;
  latitude?: number; longitude?: number;
};
export async function validateShipbubbleAddress(address: ShipbubbleAddress) {
  return shipbubbleRequest<Record<string, unknown>>("/shipping/address/validate", address);
}
export async function requestShipbubbleRates(input: Record<string, unknown>) {
  return shipbubbleRequest<Record<string, unknown>>("/shipping/fetch_rates", input);
}
export async function createShipbubbleLabel(input: {
  request_token: string; service_code: string; courier_id: string;
}) {
  return shipbubbleRequest<Record<string, unknown>>("/shipping/labels", input);
}
export async function listShipbubbleLabels() {
  return shipbubbleRequest<{ results?: Array<Record<string, unknown>> }>("/shipping/labels");
}
