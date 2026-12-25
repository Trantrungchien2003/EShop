import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export {
  getDisplayPrice,
  type DisplayPrice,
} from "@/lib/catalog/display-price";

export const HOME_CATEGORY_PAGE_SIZE = 5;

export const HOME_ON_SALE_PAGE_SIZE = 8;

export const HOME_ON_SALE_FETCH_SIZE = 20;

export const HOME_NEWEST_FETCH_SIZE = 15;

export const HOME_BEST_SELLERS_COUNT = 8;

export const HOME_BEST_SELLERS_FETCH_COUNT = 12;

export const HOME_BEST_SELLERS_MIN_COUNT = 4;

type HomeProductsQueryOptions = {
  language: Locale;
  currency: Currency;
  pageSize: number;
  categoryId?: number;
  onSale?: true;
  sort?: "newest" | "priceAsc" | "priceDesc";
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
  if (options.sort) {
    query.set("sort", options.sort);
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

/** The earliest end among running sales, or null when none is shown. */
export function getEarliestSaleEnd(
  products: readonly Pick<CatalogProduct, "sale">[],
): string | null {
  let earliest: string | null = null;
  for (const product of products) {
    const endAt = product.sale?.endAt;
    if (!endAt) continue;
    if (earliest === null || Date.parse(endAt) < Date.parse(earliest)) {
      earliest = endAt;
    }
  }
  return earliest;
}

/** Highest real discount percentage among running sales, or 0 when none. */
export function getHighestSalePercent(
  products: readonly Pick<CatalogProduct, "sale">[],
): number {
  let highest = 0;
  for (const product of products) {
    const percent = product.sale?.percent ?? 0;
    if (percent > highest) highest = percent;
  }
  return highest;
}

export type CountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

/** Splits the time left until `endAt` into parts; null once it has passed. */
export function getCountdownParts(
  endAt: string,
  now: number,
): CountdownParts | null {
  const left = Math.floor((Date.parse(endAt) - now) / 1000);
  if (!Number.isFinite(left) || left <= 0) return null;
  return {
    days: Math.floor(left / 86400),
    hours: Math.floor((left % 86400) / 3600),
    minutes: Math.floor((left % 3600) / 60),
    seconds: left % 60,
  };
}
