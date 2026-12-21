import "server-only";

import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { PRODUCT_ROW_SIZE } from "@/components/product-row";
import { getFromPublicApi } from "@/lib/api/public-api";
import type { CatalogProduct, CatalogProductPage } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import type { ProductDetail } from "./types";

/**
 * Loads a visible product by slug in either language, deduplicated between
 * generateMetadata and the page within one request.
 */
export const getProductBySlug = cache(
  async (slug: string, language: Locale): Promise<ProductDetail | null> => {
    const query = new URLSearchParams({ language });
    return getFromPublicApi<ProductDetail>(
      `/api/products/${encodeURIComponent(slug)}?${query}`,
    );
  },
);

/**
 * Loads active accessories of a visible product in display order. Returns an
 * empty list when the API fails so the rest of the product page still renders.
 */
export const getProductAccessories = cache(
  async (productId: number, language: Locale): Promise<CatalogProduct[]> => {
    const query = new URLSearchParams({ language });

    try {
      const items = await getFromPublicApi<CatalogProduct[]>(
        `/api/products/${productId}/accessories?${query}`,
      );
      return items ?? [];
    } catch (error) {
      unstable_rethrow(error);
      console.error(
        `The accessories for product ${productId} could not be loaded.`,
        error,
      );
      return [];
    }
  },
);

/**
 * Loads up to 5 other products from the same category. Returns an empty list
 * when the API fails so the rest of the product page still renders.
 */
export const getRelatedProducts = cache(
  async (
    categoryId: number,
    excludeProductId: number,
    language: Locale,
    currency: Currency,
  ): Promise<CatalogProduct[]> => {
    const query = new URLSearchParams({
      language,
      categoryId: String(categoryId),
      currency: currency.toLowerCase(),
      page: "1",
      pageSize: String(PRODUCT_ROW_SIZE + 1),
    });

    try {
      const page = await getFromPublicApi<CatalogProductPage>(
        `/api/products?${query}`,
      );
      if (!page) return [];
      return page.items
        .filter((item) => item.id !== excludeProductId)
        .slice(0, PRODUCT_ROW_SIZE);
    } catch (error) {
      unstable_rethrow(error);
      console.error(
        `The related products for category ${categoryId} could not be loaded.`,
        error,
      );
      return [];
    }
  },
);
