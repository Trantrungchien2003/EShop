export { parseQuantityInput, stepQuantity } from "@/lib/cart/cart-storage";
export { formatTemplate } from "@/lib/format-template";

const DEFAULT_META_DESCRIPTION_LENGTH = 155;

export type SpecRow = {
  key: string;
  label: string;
  value: string;
};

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

/**
 * Builds ordered specification rows using dictionary labels.
 * Unknown keys and keys with no non-empty values are skipped. Values stored as
 * codes, such as "directThermal", are shown with their text in valueLabels.
 */
export function getVisibleSpecEntries(
  specs: Record<string, string[]>,
  labels: Record<string, string>,
  valueLabels: Record<string, string>,
): SpecRow[] {
  const rows: SpecRow[] = [];

  for (const [key, label] of Object.entries(labels)) {
    if (!Object.hasOwn(specs, key)) continue;
    const rawValues = specs[key];
    if (!Array.isArray(rawValues)) continue;

    const values = rawValues
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0)
      .map((entry) =>
        Object.hasOwn(valueLabels, entry) ? valueLabels[entry] : entry,
      );
    if (values.length === 0) continue;

    rows.push({
      key,
      label,
      value: values.join(", "),
    });
  }

  return rows;
}

/** Splits plain-text compatibility notes into trimmed, non-empty lines. */
export function parseCompatibilityLines(compatibility: string): string[] {
  return compatibility
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}
