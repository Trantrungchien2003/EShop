import type { Currency } from "@/lib/format-price";

export const REGIONS = ["vn", "international"] as const;

export type Region = (typeof REGIONS)[number];

export const DEFAULT_REGION: Region = "vn";

export const REGION_COOKIE = "region";

export const REGION_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function isRegion(value: string | undefined | null): value is Region {
  return REGIONS.some((region) => region === value);
}

/** Falls back to Vietnam when the cookie is missing or invalid. */
export function parseRegion(value: string | undefined | null): Region {
  return isRegion(value) ? value : DEFAULT_REGION;
}

/** Currency follows the delivery region, never the interface language. */
export function getCurrency(region: Region): Currency {
  return region === "international" ? "USD" : "VND";
}
