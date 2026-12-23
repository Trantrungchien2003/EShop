import type { BannerStatus } from "./types";

export const BANNERS_PATH = "/admin/banners";

export type BannerStatusFilter = "" | BannerStatus;

/** The filters of the banner list, as they appear in the address bar. Empty means no filter. */
export type BannerFilters = {
  status: BannerStatusFilter;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

const VALID_STATUSES: ReadonlySet<string> = new Set<BannerStatus>([
  "upcoming",
  "running",
  "ended",
  "off",
]);

function isBannerStatus(value: string): value is BannerStatus {
  return VALID_STATUSES.has(value);
}

/** People can type anything in the address bar, so values the API would refuse are ignored. */
export function readBannerFilters(params: SearchParams): BannerFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const status = read("status");

  return {
    status: isBannerStatus(status) ? status : "",
    page: /^[1-9]\d{0,4}$/.test(read("page")) ? Number(read("page")) : 1,
  };
}

/** "?status=running&page=2", or an empty string without active filters. */
export function toQueryString(filters: BannerFilters): string {
  const query = new URLSearchParams();
  if (filters.status) query.set("status", filters.status);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}
