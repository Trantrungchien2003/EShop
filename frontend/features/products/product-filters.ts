export const PRODUCTS_PATH = "/admin/products";

/** The filters of the product list, as they appear in the address bar. Empty means no filter. */
export type ProductFilters = {
  search: string;
  categoryId: string;
  brandId: string;
  isActive: "" | "true" | "false";
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

/** People can type anything in the address bar, so values the API would refuse are ignored. */
export function readProductFilters(params: SearchParams): ProductFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const readId = (name: string) =>
    /^[1-9]\d{0,8}$/.test(read(name)) ? read(name) : "";
  const isActive = read("isActive");

  return {
    search: read("search").slice(0, 100),
    categoryId: readId("categoryId"),
    brandId: readId("brandId"),
    isActive: isActive === "true" || isActive === "false" ? isActive : "",
    page: /^[1-9]\d{0,4}$/.test(read("page")) ? Number(read("page")) : 1,
  };
}

/** "?search=may+in&page=2", or an empty string without filters. */
export function toQueryString(filters: ProductFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.categoryId) query.set("categoryId", filters.categoryId);
  if (filters.brandId) query.set("brandId", filters.brandId);
  if (filters.isActive) query.set("isActive", filters.isActive);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}
