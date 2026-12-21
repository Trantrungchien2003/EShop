import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export const HOME_CATEGORY_PAGE_SIZE = 5;

export const HOME_ON_SALE_PAGE_SIZE = 4;

type HomeProductsQueryOptions = {
  language: Locale;
  currency: Currency;
  pageSize: number;
  categoryId?: number;
  onSale?: true;
};

/** Builds the query string for GET /api/products on the home page. */
export function buildHomeProductsQuery(
  options: HomeProductsQueryOptions,
): string {
  const query = new URLSearchParams();
  query.set("language", options.language);

  if (options.categoryId !== undefined) {
    query.set("categoryId", String(options.categoryId));
  }
  if (options.onSale) {
    query.set("onSale", "true");
  }

  query.set("currency", options.currency.toLowerCase());
  query.set("page", "1");
  query.set("pageSize", String(options.pageSize));

  return `?${query}`;
}

export function formatProductCount(
  count: number,
  singularTemplate: string,
  pluralTemplate: string,
): string {
  const template = count === 1 ? singularTemplate : pluralTemplate;
  return template.replace("{count}", String(count));
}

export function buildIndustrySearchHref(locale: Locale, query: string): string {
  const params = new URLSearchParams({ q: query });
  return `/${locale}/search?${params}`;
}

/**
 * Hides trailing cards in a 5-card category row so each breakpoint fills complete rows:
 * 4 on phones (2x2), 3 at sm, 4 at lg, and 5 at xl.
 */
export function getCategoryRowItemVisibility(index: number): string {
  if (index === 3) return "grid sm:hidden lg:grid";
  if (index >= 4) return "hidden xl:grid";
  return "grid";
}
