import type { DiscountStatus } from "./types";

export const DISCOUNTS_PATH = "/admin/discounts";

export const DEFAULT_DISCOUNT_STATUS: DiscountStatus = "running";

/** The filters of the discount list, as they appear in the address bar. */
export type DiscountFilters = {
  status: DiscountStatus;
  search: string;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

function isDiscountStatus(value: string): value is DiscountStatus {
  return value === "running" || value === "upcoming" || value === "ended";
}

/** People can type anything in the address bar, so values the API would refuse are ignored. */
export function readDiscountFilters(params: SearchParams): DiscountFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const status = read("status");

  return {
    status: isDiscountStatus(status) ? status : DEFAULT_DISCOUNT_STATUS,
    search: read("search").slice(0, 100),
    page: /^[1-9]\d{0,4}$/.test(read("page")) ? Number(read("page")) : 1,
  };
}

/** "?status=upcoming&search=may+in&page=2", omitting default status and page 1. */
export function toQueryString(filters: DiscountFilters): string {
  const query = new URLSearchParams();
  if (filters.status !== DEFAULT_DISCOUNT_STATUS) {
    query.set("status", filters.status);
  }
  if (filters.search) query.set("search", filters.search);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}

/** Query string for the API, which returns all statuses if status is omitted. */
export function toApiQueryString(filters: DiscountFilters): string {
  const query = new URLSearchParams();
  query.set("status", filters.status);
  if (filters.search) query.set("search", filters.search);
  if (filters.page > 1) query.set("page", String(filters.page));
  return `?${query}`;
}
