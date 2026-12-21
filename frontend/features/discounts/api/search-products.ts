import {
  searchAdminProducts,
  type SearchAdminProductsResult,
} from "@/lib/api/search-admin-products";

export const PICKER_PAGE_SIZE = 20;

export type SearchProductsParams = {
  search: string;
  categoryId: string;
  page: number;
};

export type SearchProductsResult = SearchAdminProductsResult;

/** Searches products from the browser for the discount product picker. */
export function searchPickableProducts(
  params: SearchProductsParams,
  signal?: AbortSignal,
): Promise<SearchProductsResult> {
  return searchAdminProducts(
    {
      search: params.search,
      categoryId: params.categoryId,
      page: params.page,
      pageSize: PICKER_PAGE_SIZE,
    },
    signal,
  );
}
