import "server-only";

import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { getFromPublicApi } from "@/lib/api/public-api";
import {
  buildCategoryBrandChips,
  buildQuickFilterChips,
} from "@/lib/catalog/filter-links";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import type {
  CatalogFilterFacets,
  CatalogProductPage,
  MegaMenuCategory,
} from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export const CATEGORY_ROW_FETCH_SIZE = 10;

export const MEGA_MENU_FEATURED_LIMIT = 6;

const EMPTY_FACETS: CatalogFilterFacets = {
  brands: [],
  connectivity: [],
  paperWidth: [],
  barcodeType: [],
};

function emptyProductPage(pageSize: number): CatalogProductPage {
  return {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize,
  };
}

/** Loads filter facets for a category or the whole catalog, deduplicated per request. */
export const getCatalogFilters = cache(
  async (categoryId?: number): Promise<CatalogFilterFacets> => {
    const query = categoryId !== undefined ? `?categoryId=${categoryId}` : "";
    try {
      const data = await getFromPublicApi<CatalogFilterFacets>(
        `/api/products/filters${query}`,
      );
      return data ?? EMPTY_FACETS;
    } catch (error) {
      unstable_rethrow(error);
      console.error("The catalog filters could not be loaded.", error);
      return EMPTY_FACETS;
    }
  },
);

/** Loads products for a category (default newest, pageSize=10), deduplicated across header and home. */
export const getCategoryProducts = cache(
  async (
    language: Locale,
    categoryId: number,
    currency: Currency,
    sort: "newest" | "priceAsc" = "newest",
    pageSize: number = CATEGORY_ROW_FETCH_SIZE,
  ): Promise<CatalogProductPage> => {
    const params = new URLSearchParams({
      language,
      categoryId: String(categoryId),
      currency: currency.toLowerCase(),
      sort,
      page: "1",
      pageSize: String(pageSize),
    });

    try {
      const data = await getFromPublicApi<CatalogProductPage>(
        `/api/products?${params}`,
      );
      return data ?? emptyProductPage(pageSize);
    } catch (error) {
      unstable_rethrow(error);
      console.error(
        `The products for category ${categoryId} (${sort}) could not be loaded.`,
        error,
      );
      return emptyProductPage(pageSize);
    }
  },
);

/** Loads all categories with their quick filters, brands and up to 6 featured products at once. */
export const getMegaMenuCategories = cache(
  async (language: Locale, currency: Currency): Promise<MegaMenuCategory[]> => {
    const categories = await getMenuCategories();
    if (categories.length === 0) return [];

    const [facetPages, productPages] = await Promise.all([
      Promise.all(categories.map((category) => getCatalogFilters(category.id))),
      Promise.all(
        categories.map((category) =>
          getCategoryProducts(
            language,
            category.id,
            currency,
            "newest",
            CATEGORY_ROW_FETCH_SIZE,
          ),
        ),
      ),
    ]);

    return categories.map((category, index) => {
      const facets = facetPages[index] ?? EMPTY_FACETS;
      const page =
        productPages[index] ?? emptyProductPage(CATEGORY_ROW_FETCH_SIZE);
      const slug = category[language].slug;
      const basePath = `/${language}/categories/${slug}`;

      return {
        id: category.id,
        name: category[language].name,
        slug,
        viSlug: category.vi.slug,
        enSlug: category.en.slug,
        totalCount: page.totalCount,
        quickFilters: buildQuickFilterChips(facets, basePath),
        brands: buildCategoryBrandChips(facets, basePath),
        featuredProducts: page.items.slice(0, MEGA_MENU_FEATURED_LIMIT),
      };
    });
  },
);
