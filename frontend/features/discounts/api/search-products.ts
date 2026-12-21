import type { PickableProductPage } from "../types";

export const PICKER_PAGE_SIZE = 20;

export type SearchProductsParams = {
  search: string;
  categoryId: string;
  page: number;
};

export type SearchProductsResult =
  | { status: "ok"; data: PickableProductPage }
  | { status: "signedOut" | "failed" };

/** Searches products from the browser for the discount product picker. */
export async function searchPickableProducts(
  params: SearchProductsParams,
  signal?: AbortSignal,
): Promise<SearchProductsResult> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.page > 1) query.set("page", String(params.page));
  query.set("pageSize", String(PICKER_PAGE_SIZE));

  try {
    const response = await fetch(`/api/admin/products?${query}`, { signal });
    if (response.status === 401) return { status: "signedOut" };
    if (!response.ok) return { status: "failed" };
    const data = (await response.json()) as PickableProductPage;
    return { status: "ok", data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}
