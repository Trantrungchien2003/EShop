import type { CatalogProduct } from "@/lib/catalog/types";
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

export type DisplayPrice =
  | { kind: "quote" }
  | { kind: "regular"; price: number }
  | { kind: "sale"; price: number; original: number; percent: number };

/** What a banner shows for a product's price, by the same rules as the product card. */
export function getDisplayPrice(
  product: Pick<
    CatalogProduct,
    "isQuoteOnly" | "priceVnd" | "priceUsd" | "sale"
  >,
  currency: Currency,
): DisplayPrice {
  const original = currency === "VND" ? product.priceVnd : product.priceUsd;
  if (product.isQuoteOnly || original === null) return { kind: "quote" };

  const sale = product.sale;
  const salePrice = sale
    ? currency === "VND"
      ? sale.priceVnd
      : sale.priceUsd
    : null;
  if (sale && salePrice !== null && salePrice < original) {
    return { kind: "sale", price: salePrice, original, percent: sale.percent };
  }
  return { kind: "regular", price: original };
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
