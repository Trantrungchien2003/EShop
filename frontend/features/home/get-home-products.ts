import "server-only";

import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { getFromPublicApi } from "@/lib/api/public-api";
import type { CatalogProduct, CatalogProductPage } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import {
  buildBestSellersQuery,
  buildHomeProductsQuery,
  HOME_CATEGORY_PAGE_SIZE,
  HOME_ON_SALE_PAGE_SIZE,
} from "./home-helpers";

function emptyProductPage(pageSize: number): CatalogProductPage {
  return {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize,
  };
}

async function fetchHomeProducts(
  query: string,
  pageSize: number,
  context: string,
): Promise<CatalogProductPage> {
  try {
    const data = await getFromPublicApi<CatalogProductPage>(
      `/api/products${query}`,
    );
    return data ?? emptyProductPage(pageSize);
  } catch (error) {
    // Next.js uses errors for its own signals, such as redirects and dynamic bailouts.
    unstable_rethrow(error);
    console.error(`The home products (${context}) could not be loaded.`, error);
    return emptyProductPage(pageSize);
  }
}

/**
 * Loads up to 5 products and totalCount for a category, deduplicated across
 * the category tiles and category rows within one request.
 */
export const getHomeCategoryProducts = cache(
  async (
    language: Locale,
    categoryId: number,
    currency: Currency,
  ): Promise<CatalogProductPage> => {
    const query = buildHomeProductsQuery({
      language,
      categoryId,
      currency,
      pageSize: HOME_CATEGORY_PAGE_SIZE,
    });
    return fetchHomeProducts(
      query,
      HOME_CATEGORY_PAGE_SIZE,
      `category ${categoryId}`,
    );
  },
);

/** Loads up to 4 on-sale products for the home page band; empty when the API fails. */
export const getHomeOnSaleProducts = cache(
  async (language: Locale, currency: Currency): Promise<CatalogProductPage> => {
    const query = buildHomeProductsQuery({
      language,
      onSale: true,
      currency,
      pageSize: HOME_ON_SALE_PAGE_SIZE,
    });
    return fetchHomeProducts(query, HOME_ON_SALE_PAGE_SIZE, "on-sale");
  },
);

/** Loads up to 8 best-selling products for the home page; empty when the API fails. */
export const getHomeBestSellers = cache(
  async (language: Locale): Promise<CatalogProduct[]> => {
    try {
      const data = await getFromPublicApi<CatalogProduct[]>(
        `/api/products/best-sellers${buildBestSellersQuery(language)}`,
      );
      return Array.isArray(data) ? data : [];
    } catch (error) {
      // Next.js uses errors for its own signals, such as redirects and dynamic bailouts.
      unstable_rethrow(error);
      console.error("The home best sellers could not be loaded.", error);
      return [];
    }
  },
);
