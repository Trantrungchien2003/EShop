export const MAX_SEARCH_LENGTH = 100;

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Trims, collapses inner spaces, and caps length at 100 characters for the API. */
export function normalizeSearchQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, " ").slice(0, MAX_SEARCH_LENGTH).trimEnd();
}

/** Reads `q` from search params; a missing or repeated `q` counts as empty. */
export function readSearchQuery(params: RawSearchParams): string {
  const value = params.q;
  if (typeof value !== "string") return "";
  return normalizeSearchQuery(value);
}
