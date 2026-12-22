import "server-only";

import { unstable_rethrow } from "next/navigation";

import { getFromPublicApi } from "@/lib/api/public-api";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import type { CatalogProductPage } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import type { BundleCategory } from "./types";

export const BUNDLE_PRODUCTS_PER_CATEGORY = 24;

/**
 * Loads every visible category and up to 24 products in each for the bundle
 * builder, keeping the menu category order. A category whose products fail to
 * load comes back empty so the rest of the page still works.
 */
export async function getBundleCategories(
  locale: Locale,
  currency: Currency,
): Promise<BundleCategory[]> {
  const categories = await getMenuCategories();
  const apiCurrency = currency.toLowerCase();

  return Promise.all(
    categories.map(async (category): Promise<BundleCategory> => {
      const { name, slug } = category[locale];
      const query = new URLSearchParams({
        language: locale,
        categoryId: String(category.id),
        currency: apiCurrency,
        page: "1",
        pageSize: String(BUNDLE_PRODUCTS_PER_CATEGORY),
      });

      try {
        const page = await getFromPublicApi<CatalogProductPage>(
          `/api/products?${query}`,
        );
        return {
          id: category.id,
          name,
          slug,
          products: page?.items ?? [],
          totalCount: page?.totalCount ?? 0,
        };
      } catch (error) {
        unstable_rethrow(error);
        console.error(
          `The bundle products for category ${category.id} could not be loaded.`,
          error,
        );
        return {
          id: category.id,
          name,
          slug,
          products: [],
          totalCount: 0,
        };
      }
    }),
  );
}
