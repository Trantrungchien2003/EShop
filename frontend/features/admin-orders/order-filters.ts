import type { OrderStatus, PaymentStatus } from "./types";

export const ORDERS_PATH = "/admin/orders";
export const ORDERS_PAGE_SIZE = 20;

export type OrderFilters = {
  status: "" | OrderStatus;
  paymentStatus: "" | PaymentStatus;
  search: string;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

const VALID_STATUSES: readonly OrderStatus[] = [
  "new",
  "confirmed",
  "shipping",
  "completed",
  "cancelled",
];

const VALID_PAYMENT_STATUSES: readonly PaymentStatus[] = ["unpaid", "paid"];

function isOrderStatus(value: string): value is OrderStatus {
  return VALID_STATUSES.some((status) => status === value);
}

function isPaymentStatus(value: string): value is PaymentStatus {
  return VALID_PAYMENT_STATUSES.some((status) => status === value);
}

/** Reads order list filters from the address bar, ignoring invalid or repeated values. */
export function readOrderFilters(params: SearchParams): OrderFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };

  const status = read("status");
  const paymentStatus = read("paymentStatus");
  const pageText = read("page");

  return {
    status: isOrderStatus(status) ? status : "",
    paymentStatus: isPaymentStatus(paymentStatus) ? paymentStatus : "",
    search: read("search").slice(0, 100),
    page: /^[1-9]\d{0,4}$/.test(pageText) ? Number(pageText) : 1,
  };
}

/** Builds a clean query string for the browser address bar, omitting empty values and page 1. */
export function toOrderQueryString(filters: OrderFilters): string {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.paymentStatus) query.set("paymentStatus", filters.paymentStatus);
  if (filters.search) query.set("search", filters.search);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}

/** Builds the query string for GET /api/admin/orders. */
export function toOrderApiQueryString(filters: OrderFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.status) query.set("status", filters.status);
  if (filters.paymentStatus) query.set("paymentStatus", filters.paymentStatus);
  query.set("page", String(filters.page));
  query.set("pageSize", String(ORDERS_PAGE_SIZE));
  return `?${query}`;
}
