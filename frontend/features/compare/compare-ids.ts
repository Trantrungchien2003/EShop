import { MAX_COMPARE_ITEMS } from "@/lib/compare/compare-storage";

/** The address-bar parameter that holds the compared product ids, so a comparison can be shared. */
export const COMPARE_IDS_PARAM = "ids";

const ID_PATTERN = /^[1-9]\d{0,8}$/;

/**
 * Reads "12.15.3" into [12, 15, 3]. Ignores broken or repeated entries and
 * caps the list at the 4 products the comparison API accepts.
 */
export function readCompareIdsParam(
  value: string | string[] | null | undefined,
): number[] {
  if (typeof value !== "string" || value === "") return [];

  const ids: number[] = [];
  for (const token of value.split(".")) {
    if (!ID_PATTERN.test(token)) continue;

    const productId = Number(token);
    if (ids.includes(productId)) continue;

    ids.push(productId);
    if (ids.length >= MAX_COMPARE_ITEMS) break;
  }

  return ids;
}

/** Writes the product ids for the address bar; an empty list is an empty string. */
export function writeCompareIdsParam(ids: readonly number[]): string {
  const clean: number[] = [];
  for (const id of ids) {
    if (!Number.isInteger(id) || id <= 0 || clean.includes(id)) continue;
    clean.push(id);
    if (clean.length >= MAX_COMPARE_ITEMS) break;
  }
  return clean.join(".");
}

export function removeCompareId(
  ids: readonly number[],
  productId: number,
): number[] {
  return ids.filter((id) => id !== productId);
}
