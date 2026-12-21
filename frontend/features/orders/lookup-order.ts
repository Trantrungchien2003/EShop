import type { OrderTracking } from "@/lib/orders/types";

export type OrderLookupResult =
  | { status: "found"; order: OrderTracking }
  | { status: "notFound" }
  | { status: "tooManyRequests" }
  | { status: "failed" };

function isOrderTracking(value: unknown): value is OrderTracking {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.code === "string" &&
    typeof record.status === "string" &&
    Array.isArray(record.items) &&
    Array.isArray(record.history)
  );
}

/** Parses the HTTP status and JSON body returned by POST /api/orders/lookup. */
export function parseOrderLookupResponse(
  status: number,
  body: unknown,
): OrderLookupResult {
  if (status === 200 && isOrderTracking(body)) {
    return { status: "found", order: body };
  }
  if (status === 404) {
    return { status: "notFound" };
  }
  if (status === 429) {
    return { status: "tooManyRequests" };
  }
  return { status: "failed" };
}

/** Looks up an order via POST /api/orders/lookup so the phone number never enters a URL or log. */
export async function lookupOrder(params: {
  code: string;
  phone: string;
  signal?: AbortSignal;
}): Promise<OrderLookupResult> {
  try {
    const response = await fetch("/api/orders/lookup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        code: params.code.trim(),
        phone: params.phone.trim(),
      }),
      signal: params.signal,
    });

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    return parseOrderLookupResponse(response.status, body);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}
