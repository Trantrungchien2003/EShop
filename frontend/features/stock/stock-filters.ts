export const STOCK_PATH = "/admin/stock";
export const STOCK_PAGE_SIZE = 20;
export const STOCK_MOVEMENTS_PAGE_SIZE = 20;

export type StockFilters = {
  search: string;
  lowStock: boolean;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

function readString(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function readPageValue(value: string | string[] | undefined): number {
  const text = readString(value);
  return /^[1-9]\d{0,4}$/.test(text) ? Number(text) : 1;
}

/** Reads stock list filters from the address bar, ignoring invalid or repeated values. */
export function readStockFilters(params: SearchParams): StockFilters {
  return {
    search: readString(params.search).slice(0, 100),
    lowStock: readString(params.lowStock) === "true",
    page: readPageValue(params.page),
  };
}

/** Builds a clean query string for /admin/stock, omitting empty search, false lowStock, and page 1. */
export function toStockQueryString(filters: StockFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.lowStock) query.set("lowStock", "true");
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}

/** Builds the query string for GET /api/admin/stock. */
export function toStockApiQueryString(filters: StockFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.lowStock) query.set("lowStock", "true");
  query.set("page", String(filters.page));
  query.set("pageSize", String(STOCK_PAGE_SIZE));
  return `?${query}`;
}

/** Reads the movements page number from the address bar, ignoring invalid or repeated values. */
export function readMovementsPage(params: SearchParams): number {
  return readPageValue(params.page);
}

/** Builds a clean query string for /admin/stock/[productId], omitting page 1. */
export function toMovementsQueryString(page: number): string {
  return page > 1 ? `?page=${page}` : "";
}

/** Builds the query string for GET /api/admin/stock/{productId}/movements. */
export function toMovementsApiQueryString(page: number): string {
  const query = new URLSearchParams();
  query.set("page", String(page));
  query.set("pageSize", String(STOCK_MOVEMENTS_PAGE_SIZE));
  return `?${query}`;
}
