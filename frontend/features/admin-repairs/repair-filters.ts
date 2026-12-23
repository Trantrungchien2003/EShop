import type { RepairStatus } from "./types";

export const REPAIRS_PATH = "/admin/repairs";
export const REPAIRS_PAGE_SIZE = 20;

export const ALL_REPAIR_STATUSES: readonly RepairStatus[] = [
  "received",
  "checking",
  "repairing",
  "ready",
  "returned",
  "rejected",
  "cancelled",
];

export type RepairFilters = {
  search: string;
  status: "" | RepairStatus;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

export function isRepairStatus(value: string): value is RepairStatus {
  return ALL_REPAIR_STATUSES.some((status) => status === value);
}

function readString(value: string | string[] | undefined): string {
  return typeof value === "string" ? value.trim() : "";
}

function readPageValue(value: string | string[] | undefined): number {
  const text = readString(value);
  return /^[1-9]\d{0,4}$/.test(text) ? Number(text) : 1;
}

/** Reads admin repair list filters from the address bar, ignoring invalid or repeated values. */
export function readRepairFilters(params: SearchParams): RepairFilters {
  const statusText = readString(params.status);

  return {
    search: readString(params.search).slice(0, 100),
    status: isRepairStatus(statusText) ? statusText : "",
    page: readPageValue(params.page),
  };
}

/** Builds a clean query string for /admin/repairs, omitting empty filters and page 1. */
export function toRepairQueryString(filters: RepairFilters): string {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.search) query.set("search", filters.search);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}

/** Builds the query string for GET /api/admin/repairs. */
export function toRepairApiQueryString(filters: RepairFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.status) query.set("status", filters.status);
  query.set("page", String(filters.page));
  query.set("pageSize", String(REPAIRS_PAGE_SIZE));
  return `?${query}`;
}
