export type SpecRow = {
  key: string;
  label: string;
  value: string;
};

/**
 * Formats one specification's values for display, trimming blanks and replacing
 * coded values (such as "directThermal") with their dictionary text.
 */
export function formatSpecValue(
  rawValues: readonly string[] | undefined,
  valueLabels: Record<string, string>,
): string | null {
  if (!Array.isArray(rawValues)) return null;

  const values = rawValues
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0)
    .map((entry) =>
      Object.hasOwn(valueLabels, entry) ? valueLabels[entry] : entry,
    );

  if (values.length === 0) return null;
  return values.join(", ");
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
    const value = formatSpecValue(specs[key], valueLabels);
    if (value === null) continue;

    rows.push({ key, label, value });
  }

  return rows;
}
