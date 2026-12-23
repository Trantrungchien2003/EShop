import { normalizeSerialNumber } from "@/lib/serial-numbers";

export const PENDING_SERIAL_ORDERS_PATH = "/admin/stock/orders";
export const PENDING_SERIAL_ORDERS_PAGE_SIZE = 20;
export const SERIAL_LOOKUP_PATH = "/admin/serials";

type SearchParams = Record<string, string | string[] | undefined>;

function readString(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

/** Reads the page number for /admin/stock/orders, ignoring invalid or repeated values. */
export function readPendingSerialOrdersPage(params: SearchParams): number {
  const text = readString(params.page);
  return /^[1-9]\d{0,4}$/.test(text) ? Number(text) : 1;
}

/** Builds a clean query string for /admin/stock/orders, omitting page 1. */
export function toPendingSerialOrdersQueryString(page: number): string {
  return page > 1 ? `?page=${page}` : "";
}

/** Builds the query string for GET /api/admin/stock/orders. */
export function toPendingSerialOrdersApiQueryString(page: number): string {
  const query = new URLSearchParams();
  query.set("page", String(page));
  query.set("pageSize", String(PENDING_SERIAL_ORDERS_PAGE_SIZE));
  return `?${query}`;
}

/** Reads and normalizes the serial lookup query (?q=) from the address bar without truncating. */
export function readSerialLookupQuery(params: SearchParams): string {
  const raw = readString(params.q);
  if (!raw) return "";
  return normalizeSerialNumber(raw);
}

/** Builds a clean query string for /admin/serials, omitting an empty query. */
export function toSerialLookupQueryString(serialQuery: string): string {
  const normalized = normalizeSerialNumber(serialQuery);
  if (!normalized) return "";
  const query = new URLSearchParams();
  query.set("q", normalized);
  return `?${query}`;
}
