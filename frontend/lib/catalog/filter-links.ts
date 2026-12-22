import type {
  CatalogFilterFacets,
  MegaMenuBrandChip,
  QuickFilterChip,
  QuickFilterParam,
} from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/locales";

const DEFAULT_QUICK_FILTER_LIMIT = 8;

/** Builds a filtered category link in the address-bar format of features/catalog/catalog-filters.ts. */
export function buildCategoryFilterHref(
  basePath: string,
  param: "brand" | QuickFilterParam,
  value: string | number,
): string {
  const query = new URLSearchParams();
  query.set(param, String(value));
  return `${basePath}?${query}`;
}

/** Builds a search-page link filtered by a brand id. */
export function buildBrandSearchHref(locale: Locale, brandId: number): string {
  const query = new URLSearchParams();
  query.set("brand", String(brandId));
  return `/${locale}/search?${query}`;
}

/**
 * Turns category spec facets into quick-filter chips linking to filtered category pages,
 * ordered by count descending then label.
 */
export function buildQuickFilterChips(
  facets: CatalogFilterFacets,
  basePath: string,
  limit: number = DEFAULT_QUICK_FILTER_LIMIT,
): QuickFilterChip[] {
  const groups: ReadonlyArray<{
    param: QuickFilterParam;
    items: readonly { value: string; count: number }[];
  }> = [
    { param: "paperWidth", items: facets.paperWidth },
    { param: "connectivity", items: facets.connectivity },
    { param: "barcodeType", items: facets.barcodeType },
  ];

  const chips: QuickFilterChip[] = [];
  for (const group of groups) {
    for (const item of group.items) {
      if (item.count <= 0) continue;
      chips.push({
        param: group.param,
        value: item.value,
        count: item.count,
        href: buildCategoryFilterHref(basePath, group.param, item.value),
      });
    }
  }

  chips.sort(
    (first, second) =>
      second.count - first.count || first.value.localeCompare(second.value),
  );

  return chips.slice(0, limit);
}

/** Turns brand facets into category-filtered brand chips. */
export function buildCategoryBrandChips(
  facets: CatalogFilterFacets,
  basePath: string,
): MegaMenuBrandChip[] {
  return facets.brands
    .filter((brand) => brand.count > 0)
    .map((brand) => ({
      id: brand.id,
      name: brand.name,
      count: brand.count,
      href: buildCategoryFilterHref(basePath, "brand", brand.id),
    }));
}
