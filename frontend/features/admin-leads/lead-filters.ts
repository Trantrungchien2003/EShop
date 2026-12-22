import type { LeadStatus } from "./types";

export const LEADS_PATH = "/admin/leads";
export const LEADS_PAGE_SIZE = 20;

export type LeadFilters = {
  status: "" | LeadStatus;
  assignedToId: string;
  search: string;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

const VALID_STATUSES: readonly LeadStatus[] = [
  "new",
  "contacted",
  "converted",
  "closed",
];

function isLeadStatus(value: string): value is LeadStatus {
  return VALID_STATUSES.some((status) => status === value);
}

/** Reads lead list filters from the address bar, ignoring invalid or repeated values. */
export function readLeadFilters(params: SearchParams): LeadFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };

  const status = read("status");
  const assignedToId = read("assignedToId");
  const pageText = read("page");

  return {
    status: isLeadStatus(status) ? status : "",
    assignedToId: /^[1-9]\d{0,8}$/.test(assignedToId) ? assignedToId : "",
    search: read("search").slice(0, 100),
    page: /^[1-9]\d{0,4}$/.test(pageText) ? Number(pageText) : 1,
  };
}

/** Builds a clean query string for the browser address bar, omitting empty values and page 1. */
export function toLeadQueryString(filters: LeadFilters): string {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.assignedToId) query.set("assignedToId", filters.assignedToId);
  if (filters.search) query.set("search", filters.search);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}

/** Builds the query string for GET /api/admin/leads. */
export function toLeadApiQueryString(filters: LeadFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.status) query.set("status", filters.status);
  if (filters.assignedToId) query.set("assignedToId", filters.assignedToId);
  query.set("page", String(filters.page));
  query.set("pageSize", String(LEADS_PAGE_SIZE));
  return `?${query}`;
}
