import type { ProductSale } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/locales";

import { sanitizeCompareIds } from "./compare-storage";

export type CompareProduct = {
  id: number;
  sku: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  brand: string;
  categoryId: number | null;
  categoryName: string | null;
  priceVnd: number | null;
  priceUsd: number | null;
  isQuoteOnly: boolean;
  sale: ProductSale | null;
  inStock: boolean;
  warrantyMonths: number;
  specs: Record<string, string[]>;
};

export type FetchCompareProductsParams = {
  ids: readonly number[];
  language: Locale;
  signal?: AbortSignal;
};

/** Builds the /api/products/compare request URL for 1 to 4 distinct ids. */
export function buildCompareApiUrl(
  ids: readonly number[],
  language: Locale,
): string | null {
  const cleanIds = sanitizeCompareIds(ids);
  if (cleanIds.length === 0) return null;

  const params = new URLSearchParams({ language });
  for (const id of cleanIds) {
    params.append("id", String(id));
  }
  return `/api/products/compare?${params.toString()}`;
}

/** Loads product details for comparison in the requested order. */
export async function fetchCompareProducts({
  ids,
  language,
  signal,
}: FetchCompareProductsParams): Promise<CompareProduct[]> {
  const url = buildCompareApiUrl(ids, language);
  if (!url) return [];

  const response = await fetch(url, {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(`The compare API answered ${response.status}.`);
  }

  return (await response.json()) as CompareProduct[];
}
