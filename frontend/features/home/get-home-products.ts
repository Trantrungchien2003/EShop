import "server-only";

import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { getFromPublicApi } from "@/lib/api/public-api";
import {
  CATEGORY_ROW_FETCH_SIZE,
  getCategoryProducts,
} from "@/lib/catalog/get-catalog-data";
import type { CatalogProduct, CatalogProductPage } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import {
  buildBestSellersQuery,
  buildHomeProductsQuery,
  HOME_BEST_SELLERS_FETCH_COUNT,
  HOME_NEWEST_FETCH_SIZE,
  HOME_ON_SALE_FETCH_SIZE,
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
    unstable_rethrow(error);
    console.error(`The home products (${context}) could not be loaded.`, error);
    return emptyProductPage(pageSize);
  }
}

/** Loads products for a category (cached & shared with header mega menu). */
export const getHomeCategoryProducts = cache(
  async (
    language: Locale,
    categoryId: number,
    currency: Currency,
  ): Promise<CatalogProductPage> =>
    getCategoryProducts(
      language,
      categoryId,
      currency,
      "newest",
      CATEGORY_ROW_FETCH_SIZE,
    ),
);

/** Loads the lowest-priced product in a category (quote-only items sort last in the API). */
export const getHomeCategoryLowestPriceProduct = cache(
  async (
    language: Locale,
    categoryId: number,
    currency: Currency,
  ): Promise<CatalogProduct | null> => {
    const page = await getCategoryProducts(
      language,
      categoryId,
      currency,
      "priceAsc",
      1,
    );
    return page.items[0] ?? null;
  },
);

/** Loads running on-sale products, deduplicated across hero slide, sale strip and featured tabs. */
export const getHomeOnSaleProducts = cache(
  async (language: Locale, currency: Currency): Promise<CatalogProductPage> => {
    const query = buildHomeProductsQuery({
      language,
      onSale: true,
      currency,
      pageSize: HOME_ON_SALE_FETCH_SIZE,
    });
    return fetchHomeProducts(query, HOME_ON_SALE_FETCH_SIZE, "on-sale");
  },
);

/** Loads newest visible products across the catalog for the Featured tabs block. */
export const getHomeNewestProducts = cache(
  async (language: Locale, currency: Currency): Promise<CatalogProductPage> => {
    const query = buildHomeProductsQuery({
      language,
      currency,
      sort: "newest",
      pageSize: HOME_NEWEST_FETCH_SIZE,
    });
    return fetchHomeProducts(query, HOME_NEWEST_FETCH_SIZE, "newest");
  },
);

/** Loads up to 12 best-selling products for the home page; empty when the API fails. */
export const getHomeBestSellers = cache(
  async (language: Locale): Promise<CatalogProduct[]> => {
    try {
      const data = await getFromPublicApi<CatalogProduct[]>(
        `/api/products/best-sellers${buildBestSellersQuery(language, HOME_BEST_SELLERS_FETCH_COUNT)}`,
      );
      return Array.isArray(data) ? data : [];
    } catch (error) {
      unstable_rethrow(error);
      console.error("The home best sellers could not be loaded.", error);
      return [];
    }
  },
);
