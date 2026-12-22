import type {
  CreatedOrderResponse,
  CreateLeadOrderRequest,
  CreateLeadOrderResult,
  LeadStatus,
  LeadUpdateResult,
  OrderProduct,
  SearchOrderProductsResult,
} from "./types";

export async function updateLead(
  leadId: number,
  body: {
    status: LeadStatus;
    assignedToId: number | null;
    staffNote: string | null;
    version: string;
  },
): Promise<LeadUpdateResult> {
  try {
    const response = await fetch(`/api/admin/leads/${leadId}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

    if (response.ok) return { status: "saved" };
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
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

export async function createOrderFromLead(
  leadId: number,
  body: CreateLeadOrderRequest,
): Promise<CreateLeadOrderResult> {
  try {
    const response = await fetch(`/api/admin/leads/${leadId}/order`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

    if (response.ok) {
      const data = (await response.json()) as CreatedOrderResponse;
      return { status: "saved", data };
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
      };
      if (payload.reason === "alreadyConverted") {
        return { status: "alreadyConverted" };
      }
      return { status: "conflict" };
    }
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

export async function searchOrderProducts(
  search: string,
  signal?: AbortSignal,
): Promise<SearchOrderProductsResult> {
  const query = new URLSearchParams();
  if (search.trim()) query.set("search", search.trim());
  query.set("language", "vi");

  try {
    const response = await fetch(`/api/admin/order-products?${query}`, {
      signal,
    });
    if (response.status === 401) return { status: "signedOut" };
    if (!response.ok) return { status: "failed" };
    const items = (await response.json()) as OrderProduct[];
    return { status: "ok", items: Array.isArray(items) ? items : [] };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}
