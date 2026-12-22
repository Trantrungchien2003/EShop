export { parseQuantityInput, stepQuantity } from "@/lib/cart/cart-storage";
export { getVisibleSpecEntries, type SpecRow } from "@/lib/catalog/specs";
export { formatTemplate } from "@/lib/format-template";

const DEFAULT_META_DESCRIPTION_LENGTH = 155;

/**
 * Collapses whitespace to one line and truncates to at most maxLength characters
 * (including ellipsis), cutting at a word boundary when possible.
 */
export function truncateMetaDescription(
  description: string,
  maxLength = DEFAULT_META_DESCRIPTION_LENGTH,
): string | undefined {
  const normalized = description.replace(/\s+/g, " ").trim();
  if (!normalized) return undefined;
  if (normalized.length <= maxLength) return normalized;

  const limit = Math.max(1, maxLength - 1);
  const slice = normalized.slice(0, limit);
  if (normalized[limit] === " ") {
    return `${slice.trimEnd()}…`;
  }

  const lastSpace = slice.lastIndexOf(" ");
  const cut = lastSpace > 0 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
}

/** Splits plain-text compatibility notes into trimmed, non-empty lines. */
export function parseCompatibilityLines(compatibility: string): string[] {
  return compatibility
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}
