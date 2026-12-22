import { formatSpecValue } from "@/lib/catalog/specs";
import type { CompareProduct } from "@/lib/compare/compare-api";
import { formatTemplate } from "@/lib/format-template";

export type CompareTableRow = {
  key: string;
  label: string;
  values: (string | null)[];
  isDifferent: boolean;
  kind: "availability" | "text";
};

export type CompareAttributeLabels = {
  availability: string;
  inStock: string;
  outOfStock: string;
  brand: string;
  category: string;
  warranty: string;
  warrantyMonths: string;
};

/** Returns true when every compared product has the same value for a row. */
export function areAllRowValuesEqual(
  values: readonly (string | null)[],
): boolean {
  if (values.length <= 1) return true;
  const first = values[0] ?? "";
  return values.every((value) => (value ?? "") === first);
}

/** Builds the standard attribute rows (availability, brand, category, warranty). */
export function buildCompareAttributeRows(
  products: readonly CompareProduct[],
  labels: CompareAttributeLabels,
): CompareTableRow[] {
  const availabilityValues = products.map((product) =>
    product.inStock ? labels.inStock : labels.outOfStock,
  );
  const brandValues = products.map((product) => product.brand.trim() || null);
  const categoryValues = products.map(
    (product) => product.categoryName?.trim() || null,
  );
  const warrantyValues = products.map((product) =>
    product.warrantyMonths > 0
      ? formatTemplate(labels.warrantyMonths, {
          months: product.warrantyMonths,
        })
      : null,
  );

  const candidates: Array<{
    key: string;
    label: string;
    values: (string | null)[];
    kind: CompareTableRow["kind"];
  }> = [
    {
      key: "availability",
      label: labels.availability,
      values: availabilityValues,
      kind: "availability",
    },
    {
      key: "brand",
      label: labels.brand,
      values: brandValues,
      kind: "text",
    },
    {
      key: "category",
      label: labels.category,
      values: categoryValues,
      kind: "text",
    },
    {
      key: "warranty",
      label: labels.warranty,
      values: warrantyValues,
      kind: "text",
    },
  ];

  return candidates.map((row) => ({
    ...row,
    isDifferent: !areAllRowValuesEqual(row.values),
  }));
}

/**
 * Builds one row per specification key present in at least one compared
 * product, following dictionary key order and value translations.
 */
export function buildCompareSpecRows(
  products: readonly CompareProduct[],
  specLabels: Record<string, string>,
  specValues: Record<string, string>,
): CompareTableRow[] {
  const rows: CompareTableRow[] = [];

  for (const [key, label] of Object.entries(specLabels)) {
    const values = products.map((product) =>
      Object.hasOwn(product.specs, key)
        ? formatSpecValue(product.specs[key], specValues)
        : null,
    );

    if (!values.some((value) => value !== null)) continue;

    rows.push({
      key,
      label,
      values,
      isDifferent: !areAllRowValuesEqual(values),
      kind: "text",
    });
  }

  return rows;
}

/** Hides rows whose values are all equal when the differences-only switch is on. */
export function filterCompareRows(
  rows: readonly CompareTableRow[],
  differencesOnly: boolean,
  productCount: number,
): CompareTableRow[] {
  if (!differencesOnly || productCount < 2) {
    return [...rows];
  }
  return rows.filter((row) => row.isDifferent);
}
