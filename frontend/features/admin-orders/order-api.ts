import type {
  InsufficientStockItem,
  MissingSerialsItem,
  OrderMutationResult,
  OrderStatus,
} from "./types";

async function sendOrderMutation(
  method: "POST" | "PUT",
  path: string,
  body: unknown,
): Promise<OrderMutationResult> {
  try {
    const response = await fetch(path, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      return { status: "saved" };
    }
    if (response.status === 401) return { status: "signedOut" };
    if (response.status === 403) return { status: "forbidden" };
    if (response.status === 404) return { status: "notFound" };
    if (response.status === 412) return { status: "outdated" };

    if (response.status === 400) {
      const payload = (await response.json().catch(() => ({}))) as {
        errors?: Record<string, string[]>;
      };
      return { status: "invalid", errors: payload.errors ?? {} };
    }

    if (response.status === 409) {
      const payload = (await response.json().catch(() => ({}))) as {
        reason?: string;
        items?: InsufficientStockItem[] | MissingSerialsItem[];
      };
      if (payload.reason === "notEnoughStock") {
        return {
          status: "notEnoughStock",
          items: Array.isArray(payload.items)
            ? (payload.items as InsufficientStockItem[])
            : [],
        };
      }
      if (payload.reason === "missingSerials") {
        return {
          status: "missingSerials",
          items: Array.isArray(payload.items)
            ? (payload.items as MissingSerialsItem[])
            : [],
        };
      }
      return { status: "conflict" };
    }

    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

export function changeOrderStatus(
  orderId: number,
  body: {
    status: OrderStatus;
    version: string;
    shippingFee: number | null;
    note: string | null;
  },
): Promise<OrderMutationResult> {
  return sendOrderMutation("POST", `/api/admin/orders/${orderId}/status`, body);
}

export function updateOrderShippingFee(
  orderId: number,
  body: { shippingFee: number; version: string },
): Promise<OrderMutationResult> {
  return sendOrderMutation(
    "PUT",
    `/api/admin/orders/${orderId}/shipping-fee`,
    body,
  );
}

export function updateOrderPayment(
  orderId: number,
  body: { isPaid: boolean; version: string },
): Promise<OrderMutationResult> {
  return sendOrderMutation("PUT", `/api/admin/orders/${orderId}/payment`, body);
}

export function addOrderNote(
  orderId: number,
  body: { note: string },
): Promise<OrderMutationResult> {
  return sendOrderMutation("POST", `/api/admin/orders/${orderId}/notes`, body);
}
