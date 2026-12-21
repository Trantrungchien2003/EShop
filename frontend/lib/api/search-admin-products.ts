export type AdminProductSummary = {
  id: number;
  sku: string;
  name: string;
  imageUrl: string | null;
  priceVnd: number | null;
  priceUsd: number | null;
  isQuoteOnly: boolean;
  isActive: boolean;
};

export type AdminProductPage = {
  items: AdminProductSummary[];
  totalCount: number;
  page: number;
  pageSize: number;
};

export type SearchAdminProductsParams = {
  search?: string;
  categoryId?: string;
  page?: number;
  pageSize: number;
};

export type SearchAdminProductsResult =
  { status: "ok"; data: AdminProductPage } | { status: "signedOut" | "failed" };

/** Searches products in the admin API from the browser. */
export async function searchAdminProducts(
  params: SearchAdminProductsParams,
  signal?: AbortSignal,
): Promise<SearchAdminProductsResult> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  query.set("pageSize", String(params.pageSize));

  try {
    const response = await fetch(`/api/admin/products?${query}`, { signal });
    if (response.status === 401) return { status: "signedOut" };
    if (!response.ok) return { status: "failed" };
    const data = (await response.json()) as AdminProductPage;
    return { status: "ok", data };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}
