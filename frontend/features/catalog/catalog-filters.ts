import { formatPrice, type Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export const SORT_OPTIONS = ["newest", "priceAsc", "priceDesc"] as const;

export type SortOption = (typeof SORT_OPTIONS)[number];

export const DEFAULT_SORT: SortOption = "newest";

export const PAGE_SIZE = 24;

export const MAX_FILTER_VALUES = 20;

export const MAX_VALUE_LENGTH = 100;

export const MAX_PAGE = 9999;

export type CatalogFilters = {
  brand: number[];
  connectivity: string[];
  paperWidth: string[];
  barcodeType: string[];
  minPrice: number | null;
  maxPrice: number | null;
  currency: Currency | null;
  sort: SortOption;
  page: number;
};

export type SearchParams = Record<string, string | string[] | undefined>;

export type ActiveFilterChip = {
  key: string;
  label: string;
  href: string;
};

export type ActiveFilterChipLabels = {
  connectivity: string;
  paperWidth: string;
  barcodeType: string;
  priceFrom: string;
  priceTo: string;
};

export type CatalogScope =
  { categoryId?: number } | { search: string } | { onSale: true };

type ApiQueryOptions = {
  language: Locale;
  scope: CatalogScope;
  currency: Currency;
  pageSize?: number;
};

type ActiveFilterChipOptions = {
  basePath: string;
  scope?: CatalogScope;
  currency: Currency;
  brands: ReadonlyArray<{ id: number; name: string }>;
  labels: ActiveFilterChipLabels;
};

const ID_PATTERN = /^[1-9]\d{0,8}$/;
const PAGE_PATTERN = /^[1-9]\d{0,3}$/;
const VND_PLAIN_PATTERN = /^\d{1,12}$/;
const VND_GROUPED_PATTERN = /^\d{1,3}(\.\d{3})+$/;
const USD_PATTERN = /^\d{1,9}(\.\d{1,2})?$/;

function readSingle(params: SearchParams, name: string): string {
  const value = params[name];
  return typeof value === "string" ? value.trim() : "";
}

function readList(params: SearchParams, name: string): string[] {
  const value = params[name];
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return [value];
  return [];
}

function readBrandIds(params: SearchParams): number[] {
  const result: number[] = [];
  const seen = new Set<number>();

  for (const raw of readList(params, "brand")) {
    const trimmed = raw.trim();
    if (!ID_PATTERN.test(trimmed)) continue;
    const id = Number(trimmed);
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(id);
    if (result.length >= MAX_FILTER_VALUES) break;
  }

  return result;
}

function readStringValues(params: SearchParams, name: string): string[] {
  const result: string[] = [];
  const seen = new Set<string>();

  for (const raw of readList(params, name)) {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_VALUE_LENGTH) continue;
    if (seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= MAX_FILTER_VALUES) break;
  }

  return result;
}

function parseCurrencyParam(value: string): Currency | null {
  const normalized = value.toLowerCase();
  if (normalized === "vnd") return "VND";
  if (normalized === "usd") return "USD";
  return null;
}

function parsePrice(raw: string, currency: Currency): number | null {
  if (!raw) return null;

  if (currency === "VND") {
    if (VND_PLAIN_PATTERN.test(raw)) return Number(raw);
    if (VND_GROUPED_PATTERN.test(raw)) {
      const normalized = raw.replaceAll(".", "");
      if (normalized.length <= 12) return Number(normalized);
    }
    return null;
  }

  if (USD_PATTERN.test(raw)) return Number(raw);
  return null;
}

function isSortOption(value: string): value is SortOption {
  return SORT_OPTIONS.some((option) => option === value);
}

/**
 * Reads customer catalog filters from the address bar, ignoring any invalid
 * value so the API never receives a bad request.
 */
export function readCatalogFilters(
  params: SearchParams,
  visitorCurrency: Currency,
): CatalogFilters {
  const queryCurrency = parseCurrencyParam(readSingle(params, "currency"));
  const currencyMatches = queryCurrency === visitorCurrency;

  let minPrice = currencyMatches
    ? parsePrice(readSingle(params, "minPrice"), visitorCurrency)
    : null;
  let maxPrice = currencyMatches
    ? parsePrice(readSingle(params, "maxPrice"), visitorCurrency)
    : null;

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const rawSort = readSingle(params, "sort");
  const rawPage = readSingle(params, "page");
  const parsedPage = PAGE_PATTERN.test(rawPage) ? Number(rawPage) : 1;

  return {
    brand: readBrandIds(params),
    connectivity: readStringValues(params, "connectivity"),
    paperWidth: readStringValues(params, "paperWidth"),
    barcodeType: readStringValues(params, "barcodeType"),
    minPrice,
    maxPrice,
    currency: minPrice !== null || maxPrice !== null ? visitorCurrency : null,
    sort: isSortOption(rawSort) ? rawSort : DEFAULT_SORT,
    page: Math.min(parsedPage, MAX_PAGE),
  };
}

function appendScopeToApiQuery(query: URLSearchParams, scope: CatalogScope) {
  if ("search" in scope) {
    if (scope.search) query.set("search", scope.search);
  } else if ("onSale" in scope) {
    if (scope.onSale) query.set("onSale", "true");
  } else if (scope.categoryId !== undefined) {
    query.set("categoryId", String(scope.categoryId));
  }
}

/** Builds the address-bar query string, omitting default sort and page 1. */
export function toQueryString(
  filters: CatalogFilters,
  scope?: CatalogScope,
): string {
  const query = new URLSearchParams();

  if (scope && "search" in scope && scope.search) {
    query.set("q", scope.search);
  }

  for (const id of filters.brand) query.append("brand", String(id));
  for (const value of filters.connectivity) query.append("connectivity", value);
  for (const value of filters.paperWidth) query.append("paperWidth", value);
  for (const value of filters.barcodeType) query.append("barcodeType", value);

  if (filters.minPrice !== null || filters.maxPrice !== null) {
    if (filters.minPrice !== null) {
      query.set("minPrice", String(filters.minPrice));
    }
    if (filters.maxPrice !== null) {
      query.set("maxPrice", String(filters.maxPrice));
    }
    if (filters.currency) {
      query.set("currency", filters.currency.toLowerCase());
    }
  }

  if (filters.sort !== DEFAULT_SORT) query.set("sort", filters.sort);
  if (filters.page > 1) query.set("page", String(filters.page));

  return query.size > 0 ? `?${query}` : "";
}

/** Builds the query string for GET /api/products. */
export function toApiQuery(
  filters: CatalogFilters,
  options: ApiQueryOptions,
): string {
  const query = new URLSearchParams();
  query.set("language", options.language);
  appendScopeToApiQuery(query, options.scope);

  for (const id of filters.brand) query.append("brandId", String(id));
  for (const value of filters.connectivity) query.append("connectivity", value);
  for (const value of filters.paperWidth) query.append("paperWidth", value);
  for (const value of filters.barcodeType) query.append("barcodeType", value);

  if (filters.minPrice !== null) {
    query.set("minPrice", String(filters.minPrice));
  }
  if (filters.maxPrice !== null) {
    query.set("maxPrice", String(filters.maxPrice));
  }

  query.set("currency", options.currency.toLowerCase());
  query.set("sort", filters.sort);
  query.set("page", String(filters.page));
  query.set("pageSize", String(options.pageSize ?? PAGE_SIZE));

  return `?${query}`;
}

/** Builds the query string for GET /api/products/filters. */
export function toFiltersApiQuery(scope: CatalogScope): string {
  const query = new URLSearchParams();
  appendScopeToApiQuery(query, scope);
  return query.size > 0 ? `?${query}` : "";
}

export function countActiveFilters(filters: CatalogFilters): number {
  const priceCount =
    filters.minPrice !== null || filters.maxPrice !== null ? 1 : 0;
  return (
    filters.brand.length +
    filters.connectivity.length +
    filters.paperWidth.length +
    filters.barcodeType.length +
    priceCount
  );
}

/** Lists active filters as removable chips; removing a filter keeps sort and resets to page 1. */
export function getActiveFilterChips(
  filters: CatalogFilters,
  options: ActiveFilterChipOptions,
): ActiveFilterChip[] {
  const { basePath, scope, currency, brands, labels } = options;
  const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));
  const chips: ActiveFilterChip[] = [];

  for (const id of filters.brand) {
    chips.push({
      key: `brand-${id}`,
      label: brandNames.get(id) ?? `#${id}`,
      href:
        basePath +
        toQueryString(
          {
            ...filters,
            brand: filters.brand.filter((item) => item !== id),
            page: 1,
          },
          scope,
        ),
    });
  }

  for (const value of filters.connectivity) {
    chips.push({
      key: `connectivity-${value}`,
      label: `${labels.connectivity}: ${value}`,
      href:
        basePath +
        toQueryString(
          {
            ...filters,
            connectivity: filters.connectivity.filter((item) => item !== value),
            page: 1,
          },
          scope,
        ),
    });
  }

  for (const value of filters.paperWidth) {
    chips.push({
      key: `paperWidth-${value}`,
      label: `${labels.paperWidth}: ${value}`,
      href:
        basePath +
        toQueryString(
          {
            ...filters,
            paperWidth: filters.paperWidth.filter((item) => item !== value),
            page: 1,
          },
          scope,
        ),
    });
  }

  for (const value of filters.barcodeType) {
    chips.push({
      key: `barcodeType-${value}`,
      label: `${labels.barcodeType}: ${value}`,
      href:
        basePath +
        toQueryString(
          {
            ...filters,
            barcodeType: filters.barcodeType.filter((item) => item !== value),
            page: 1,
          },
          scope,
        ),
    });
  }

  if (filters.minPrice !== null || filters.maxPrice !== null) {
    let priceLabel: string;
    if (filters.minPrice !== null && filters.maxPrice !== null) {
      priceLabel = `${formatPrice(filters.minPrice, currency)} – ${formatPrice(filters.maxPrice, currency)}`;
    } else if (filters.minPrice !== null) {
      priceLabel = `${labels.priceFrom} ${formatPrice(filters.minPrice, currency)}`;
    } else if (filters.maxPrice !== null) {
      priceLabel = `${labels.priceTo} ${formatPrice(filters.maxPrice, currency)}`;
    } else {
      priceLabel = "";
    }

    chips.push({
      key: "price",
      label: priceLabel,
      href:
        basePath +
        toQueryString(
          {
            ...filters,
            minPrice: null,
            maxPrice: null,
            currency: null,
            page: 1,
          },
          scope,
        ),
    });
  }

  return chips;
}
