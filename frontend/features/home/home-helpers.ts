import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export const HOME_CATEGORY_PAGE_SIZE = 5;

export const HOME_ON_SALE_PAGE_SIZE = 4;

export const HOME_BEST_SELLERS_COUNT = 8;

export const HOME_BEST_SELLERS_MIN_COUNT = 4;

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

export function buildBestSellersQuery(
  language: Locale,
  count: number = HOME_BEST_SELLERS_COUNT,
): string {
  const query = new URLSearchParams();
  query.set("language", language);
  query.set("count", String(count));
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
