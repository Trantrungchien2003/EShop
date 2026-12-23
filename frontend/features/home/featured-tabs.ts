import { getCategoryCutout } from "@/lib/catalog/category-visuals";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/locales";

import { formatProductCount } from "./home-helpers";

/** Number of cards shown beside the left promo panel on wide desktop screens. */
export const FEATURED_ROW_SLOTS = 4;

export type FeaturedTabKey = "onSale" | "bestSellers" | "newest";

export type FeaturedCategoryOption = {
  id: number;
  name: string;
  slug: string;
};

export type FeaturedCategoryVisual =
  | { kind: "cutout"; src: string; width: number; height: number }
  | { kind: "product"; src: string };

export type FeaturedCategoryCard = {
  id: number;
  name: string;
  slug: string;
  enSlug: string;
  href: string;
  totalCount: number;
  countLabel: string;
  visual: FeaturedCategoryVisual | null;
};

export type FeaturedTabGroup = {
  key: FeaturedTabKey;
  label: string;
  promoText: string;
  allProducts: CatalogProduct[];
  byCategory: Record<number, CatalogProduct[]>;
  availableCategories: FeaturedCategoryOption[];
  defaultSeeAllHref: string;
};

type CategoryProductInput = {
  id: number;
  name: string;
  slug: string;
  products: readonly CatalogProduct[];
};

export type CategoryCardInput = {
  id: number;
  name: string;
  slug: string;
  viSlug: string;
  enSlug: string;
  totalCount: number;
  newestImageUrl: string | null;
};

/** Maps each newest product to its category in the menu. */
export function buildProductCategoryMap(
  categories: readonly CategoryProductInput[],
): Map<number, number> {
  const map = new Map<number, number>();
  for (const category of categories) {
    for (const product of category.products) {
      if (!map.has(product.id)) {
        map.set(product.id, category.id);
      }
    }
  }
  return map;
}

function groupProductsByCategory(
  products: readonly CatalogProduct[],
  categories: readonly CategoryProductInput[],
  productCategoryMap: ReadonlyMap<number, number>,
): {
  byCategory: Record<number, CatalogProduct[]>;
  availableCategories: FeaturedCategoryOption[];
} {
  const byCategory: Record<number, CatalogProduct[]> = {};

  for (const product of products) {
    const categoryId = productCategoryMap.get(product.id);
    if (categoryId === undefined) continue;
    const bucket = byCategory[categoryId] ?? [];
    bucket.push(product);
    byCategory[categoryId] = bucket;
  }

  const availableCategories: FeaturedCategoryOption[] = [];
  for (const category of categories) {
    if ((byCategory[category.id]?.length ?? 0) > 0) {
      availableCategories.push({
        id: category.id,
        name: category.name,
        slug: category.slug,
      });
    }
  }

  return { byCategory, availableCategories };
}

/**
 * Builds the Featured ("Nổi bật") tab datasets:
 * - "onSale" is omitted when no products are on sale.
 * - "bestSellers" is omitted when there are no best sellers.
 * - "newest" uses overall newest products for "All" and each category's newest products for category chips.
 */
export function buildFeaturedTabs(options: {
  locale: Locale;
  onSaleProducts: readonly CatalogProduct[];
  bestSellers: readonly CatalogProduct[];
  newestProducts: readonly CatalogProduct[];
  categories: readonly CategoryProductInput[];
  labels: {
    onSale: string;
    bestSellers: string;
    newest: string;
    onSalePromo: string;
    bestSellersPromo: string;
    newestPromo: string;
  };
}): FeaturedTabGroup[] {
  const {
    locale,
    onSaleProducts,
    bestSellers,
    newestProducts,
    categories,
    labels,
  } = options;
  const productCategoryMap = buildProductCategoryMap(categories);
  const tabs: FeaturedTabGroup[] = [];

  if (onSaleProducts.length > 0) {
    const grouped = groupProductsByCategory(
      onSaleProducts,
      categories,
      productCategoryMap,
    );
    tabs.push({
      key: "onSale",
      label: labels.onSale,
      promoText: labels.onSalePromo,
      allProducts: [...onSaleProducts],
      byCategory: grouped.byCategory,
      availableCategories: grouped.availableCategories,
      defaultSeeAllHref: `/${locale}/on-sale`,
    });
  }

  if (bestSellers.length > 0) {
    const grouped = groupProductsByCategory(
      bestSellers,
      categories,
      productCategoryMap,
    );
    tabs.push({
      key: "bestSellers",
      label: labels.bestSellers,
      promoText: labels.bestSellersPromo,
      allProducts: [...bestSellers],
      byCategory: grouped.byCategory,
      availableCategories: grouped.availableCategories,
      defaultSeeAllHref: `/${locale}/search?sort=newest`,
    });
  }

  if (newestProducts.length > 0) {
    const byCategory: Record<number, CatalogProduct[]> = {};
    const availableCategories: FeaturedCategoryOption[] = [];

    for (const category of categories) {
      if (category.products.length > 0) {
        byCategory[category.id] = [...category.products];
        availableCategories.push({
          id: category.id,
          name: category.name,
          slug: category.slug,
        });
      }
    }

    tabs.push({
      key: "newest",
      label: labels.newest,
      promoText: labels.newestPromo,
      allProducts: [...newestProducts],
      byCategory,
      availableCategories,
      defaultSeeAllHref: `/${locale}/search?sort=newest`,
    });
  }

  return tabs;
}

/** Builds category discovery cards from real catalog categories using cut-outs or newest photos. */
export function buildFeaturedCategoryCards(options: {
  locale: Locale;
  categories: readonly CategoryCardInput[];
  countSingular: string;
  countPlural: string;
}): FeaturedCategoryCard[] {
  const { locale, categories, countSingular, countPlural } = options;
  const cards: FeaturedCategoryCard[] = [];

  for (const category of categories) {
    if (category.totalCount <= 0) continue;

    const cutout = getCategoryCutout([
      category.enSlug,
      category.viSlug,
      category.slug,
    ]);
    const visual: FeaturedCategoryVisual | null = cutout
      ? { kind: "cutout", ...cutout }
      : category.newestImageUrl
        ? { kind: "product", src: category.newestImageUrl }
        : null;

    cards.push({
      id: category.id,
      name: category.name,
      slug: category.slug,
      enSlug: category.enSlug,
      href: `/${locale}/categories/${category.slug}`,
      totalCount: category.totalCount,
      countLabel: formatProductCount(
        category.totalCount,
        countSingular,
        countPlural,
      ),
      visual,
    });
  }

  return cards;
}

/**
 * Picks real non-empty categories to fill remaining slots when a featured tab
 * has fewer products than `targetSlots`. Excludes the actively filtered category,
 * avoids duplicates, and prefers categories not already represented in the tab's
 * visible products before falling back to other non-empty categories.
 */
export function selectFillerCategories(options: {
  productCount: number;
  categories: readonly FeaturedCategoryCard[];
  targetSlots?: number;
  excludedCategoryId?: number | null;
  representedCategoryIds?: ReadonlySet<number>;
}): FeaturedCategoryCard[] {
  const {
    productCount,
    categories,
    targetSlots = FEATURED_ROW_SLOTS,
    excludedCategoryId = null,
    representedCategoryIds,
  } = options;

  const needed = Math.max(0, targetSlots - productCount);
  if (needed === 0) return [];

  const seen = new Set<number>();
  const eligible: FeaturedCategoryCard[] = [];
  for (const category of categories) {
    if (
      category.totalCount <= 0 ||
      category.id === excludedCategoryId ||
      seen.has(category.id)
    ) {
      continue;
    }
    seen.add(category.id);
    eligible.push(category);
  }

  if (!representedCategoryIds || representedCategoryIds.size === 0) {
    return eligible.slice(0, needed);
  }

  const unrepresented: FeaturedCategoryCard[] = [];
  const represented: FeaturedCategoryCard[] = [];
  for (const category of eligible) {
    if (representedCategoryIds.has(category.id)) {
      represented.push(category);
    } else {
      unrepresented.push(category);
    }
  }

  return [...unrepresented, ...represented].slice(0, needed);
}

/** Resolves the visible products and matching "See all" URL for the chosen tab and category chip. */
export function resolveFeaturedSelection(
  tab: FeaturedTabGroup,
  selectedCategoryId: number | null,
  locale: Locale,
): { products: readonly CatalogProduct[]; seeAllHref: string } {
  if (selectedCategoryId === null) {
    return {
      products: tab.allProducts,
      seeAllHref: tab.defaultSeeAllHref,
    };
  }

  const matchedCategory = tab.availableCategories.find(
    (category) => category.id === selectedCategoryId,
  );
  const categoryProducts = tab.byCategory[selectedCategoryId];

  if (!matchedCategory || !categoryProducts || categoryProducts.length === 0) {
    return {
      products: tab.allProducts,
      seeAllHref: tab.defaultSeeAllHref,
    };
  }

  return {
    products: categoryProducts,
    seeAllHref: `/${locale}/categories/${matchedCategory.slug}`,
  };
}
