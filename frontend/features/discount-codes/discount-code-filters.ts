import type { DiscountCodeStatus } from "./types";

export const DISCOUNT_CODES_PATH = "/admin/discount-codes";

export type DiscountCodeStatusFilter = "" | DiscountCodeStatus;

/** The filters of the discount code list, as they appear in the address bar. Empty means no filter. */
export type DiscountCodeFilters = {
  search: string;
  status: DiscountCodeStatusFilter;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

const VALID_STATUSES: ReadonlySet<string> = new Set<DiscountCodeStatus>([
  "upcoming",
  "running",
  "ended",
  "inactive",
  "usedUp",
]);

function isDiscountCodeStatus(value: string): value is DiscountCodeStatus {
  return VALID_STATUSES.has(value);
}

/** People can type anything in the address bar, so values the API would refuse are ignored. */
export function readDiscountCodeFilters(
  params: SearchParams,
): DiscountCodeFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const status = read("status");

  return {
    search: read("search").slice(0, 100),
    status: isDiscountCodeStatus(status) ? status : "",
    page: /^[1-9]\d{0,4}$/.test(read("page")) ? Number(read("page")) : 1,
  };
}

/** "?search=TET10&status=running&page=2", or an empty string without active filters. */
export function toQueryString(filters: DiscountCodeFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.status) query.set("status", filters.status);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}
