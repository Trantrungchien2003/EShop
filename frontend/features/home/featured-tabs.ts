import type { CatalogProduct } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/locales";

export type FeaturedTabKey = "onSale" | "bestSellers" | "newest";

export type FeaturedCategoryOption = {
  id: number;
  name: string;
  slug: string;
};

export type FeaturedTabGroup = {
  key: FeaturedTabKey;
  label: string;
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

/** Maps each product id to its category id from the per-category fetches. */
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
      allProducts: [...newestProducts],
      byCategory,
      availableCategories,
      defaultSeeAllHref: `/${locale}/search?sort=newest`,
    });
  }

  return tabs;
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
