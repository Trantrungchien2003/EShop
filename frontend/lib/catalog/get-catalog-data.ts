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
  CategoryMenuEntry,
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

/** Loads all category filters and products once per request for the header and home page. */
export const getCategoryMenu = cache(
  async (
    language: Locale,
    currency: Currency,
  ): Promise<CategoryMenuEntry[]> => {
    try {
      const data = await getFromPublicApi<CategoryMenuEntry[]>(
        `/api/categories/menu?language=${language}&currency=${currency.toLowerCase()}&count=${CATEGORY_ROW_FETCH_SIZE}`,
      );
      return data ?? [];
    } catch (error) {
      unstable_rethrow(error);
      console.error("The category menu could not be loaded.", error);
      return [];
    }
  },
);

/** Keeps the category list in display order even when a menu entry is missing. */
export const getCategoryRows = cache(
  async (language: Locale, currency: Currency) => {
    const [categories, entries] = await Promise.all([
      getMenuCategories(),
      getCategoryMenu(language, currency),
    ]);
    const byId = new Map(entries.map((entry) => [entry.categoryId, entry]));

    return categories.map((category) => {
      const entry = byId.get(category.id);
      const page: CatalogProductPage = {
        items: entry?.newestProducts ?? [],
        totalCount: entry?.productCount ?? 0,
        page: 1,
        pageSize: CATEGORY_ROW_FETCH_SIZE,
      };
      return {
        category,
        page,
        facets: entry?.filters ?? EMPTY_FACETS,
        cheapestProduct: entry?.cheapestProduct ?? null,
      };
    });
  },
);

/** Builds the header menu and home category rail from the same rows. */
export const getMegaMenuCategories = cache(
  async (language: Locale, currency: Currency): Promise<MegaMenuCategory[]> => {
    const rows = await getCategoryRows(language, currency);
    return rows.map(({ category, page, facets, cheapestProduct }) => {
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
        cheapestProduct,
      };
    });
  },
);
