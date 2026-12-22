import { Suspense, type ReactNode } from "react";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Pagination } from "@/components/pagination";
import { ProductCard } from "@/components/product-card";
import { buttonVariants } from "@/components/ui/button";
import { getFromPublicApi } from "@/lib/api/public-api";
import type { Currency } from "@/lib/format-price";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

import {
  getActiveFilterChips,
  toApiQuery,
  toFiltersApiQuery,
  toQueryString,
  type CatalogFilters,
  type CatalogScope,
} from "../catalog-filters";
import type { CatalogFilterFacets, CatalogProductPage } from "../types";
import { CatalogFilterForm } from "./catalog-filter-form";
import { CatalogResultsSkeleton } from "./catalog-skeleton";
import { CatalogSortSelect } from "./catalog-sort-select";

export type CatalogEmptyState = {
  title: string;
  description?: string;
  filteredTitle?: string;
  filteredDescription?: string;
  extra?: ReactNode;
};

export type ProductCatalogProps = {
  basePath: string;
  heading: string;
  breadcrumbLabel: string;
  scope: CatalogScope;
  filters: CatalogFilters;
  locale: Locale;
  currency: Currency;
  dictionary: Dictionary;
  emptyState?: CatalogEmptyState;
};

async function CatalogResults({
  basePath,
  scope,
  filters,
  locale,
  currency,
  dictionary,
  emptyState,
}: ProductCatalogProps) {
  const apiQuery = toApiQuery(filters, {
    language: locale,
    scope,
    currency,
  });
  const filtersApiQuery = toFiltersApiQuery(scope);

  const [products, facets] = await Promise.all([
    getFromPublicApi<CatalogProductPage>(`/api/products${apiQuery}`),
    getFromPublicApi<CatalogFilterFacets>(
      `/api/products/filters${filtersApiQuery}`,
    ),
  ]);

  if (!products) {
    throw new Error("The product list is missing in the API.");
  }

  const lastPage = Math.max(
    1,
    Math.ceil(products.totalCount / products.pageSize),
  );
  if (filters.page > lastPage) {
    redirect(basePath + toQueryString({ ...filters, page: lastPage }, scope));
  }

  const resolvedFacets: CatalogFilterFacets = facets ?? {
    brands: [],
    connectivity: [],
    paperWidth: [],
    barcodeType: [],
  };

  const { catalog, pagination, product: productLabels } = dictionary;
  const clearHref =
    basePath +
    toQueryString(
      {
        brand: [],
        connectivity: [],
        paperWidth: [],
        barcodeType: [],
        minPrice: null,
        maxPrice: null,
        currency: null,
        sort: filters.sort,
        page: 1,
      },
      scope,
    );

  const chips = getActiveFilterChips(filters, {
    basePath,
    scope,
    currency,
    brands: resolvedFacets.brands,
    labels: {
      connectivity: catalog.connectivity,
      paperWidth: catalog.paperWidth,
      barcodeType: catalog.barcodeType,
      priceFrom: catalog.priceFrom,
      priceTo: catalog.priceTo,
    },
  });

  const countTemplate =
    products.totalCount === 1
      ? catalog.productCountSingular
      : catalog.productCountPlural;
  const countText = countTemplate.replace(
    "{count}",
    String(products.totalCount),
  );

  const pageCount =
    products.pageSize > 0
      ? Math.ceil(products.totalCount / products.pageSize)
      : 0;

  const resolvedEmptyState: CatalogEmptyState = emptyState ?? {
    title: catalog.emptyTitle,
    description: catalog.emptyCategoryDescription,
    filteredDescription: catalog.emptyFilteredDescription,
  };
  const hasActiveFilters = chips.length > 0;
  const emptyTitle =
    hasActiveFilters && resolvedEmptyState.filteredTitle
      ? resolvedEmptyState.filteredTitle
      : resolvedEmptyState.title;
  const emptyDescription = hasActiveFilters
    ? (resolvedEmptyState.filteredDescription ?? resolvedEmptyState.description)
    : resolvedEmptyState.description;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">{countText}</p>
        <CatalogSortSelect
          basePath={basePath}
          scope={scope}
          filters={filters}
          labels={{
            label: catalog.sortLabel,
            newest: catalog.sortNewest,
            priceAsc: catalog.sortPriceAsc,
            priceDesc: catalog.sortPriceDesc,
          }}
        />
      </div>

      {chips.length > 0 && (
        <div
          aria-label={catalog.activeFilters}
          className="flex flex-wrap items-center gap-2"
        >
          {chips.map((chip) => (
            <Link
              key={chip.key}
              href={chip.href}
              aria-label={`${catalog.removeFilter}: ${chip.label}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-xs font-medium text-secondary-foreground transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
            >
              <span>{chip.label}</span>
              <XIcon className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          ))}
          <Link
            href={clearHref}
            className="inline-flex min-h-10 items-center rounded-md px-2 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
          >
            {catalog.clearAll}
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
        <aside aria-label={catalog.filters} className="min-w-0">
          <CatalogFilterForm
            basePath={basePath}
            clearHref={clearHref}
            scope={scope}
            filters={filters}
            facets={resolvedFacets}
            currency={currency}
            labels={{
              filters: catalog.filters,
              brand: catalog.brand,
              connectivity: catalog.connectivity,
              paperWidth: catalog.paperWidth,
              barcodeType: catalog.barcodeType,
              priceRange: catalog.priceRange,
              priceFrom: catalog.priceFrom,
              priceTo: catalog.priceTo,
              applyFilters: catalog.applyFilters,
              applyingFilters: catalog.applyingFilters,
              clearAll: catalog.clearAll,
            }}
          />
        </aside>

        <div className="min-w-0 space-y-6">
          {products.items.length === 0 ? (
            <div className="space-y-4 rounded-xl border border-border px-6 py-12 text-center">
              <div className="space-y-2">
                <p className="text-base font-medium text-foreground">
                  {emptyTitle}
                </p>
                {emptyDescription && (
                  <p className="text-sm text-muted-foreground">
                    {emptyDescription}
                  </p>
                )}
              </div>
              {hasActiveFilters && (
                <div>
                  <Link
                    href={clearHref}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "min-h-10 sm:min-h-8",
                    )}
                  >
                    {catalog.clearFilters}
                  </Link>
                </div>
              )}
              {resolvedEmptyState.extra}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
              {products.items.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  locale={locale}
                  currency={currency}
                  labels={productLabels}
                />
              ))}
            </div>
          )}

          <Pagination
            page={products.page}
            pageCount={pageCount}
            getHref={(page) =>
              `${basePath}${toQueryString({ ...filters, page }, scope)}`
            }
            labels={pagination}
          />
        </div>
      </div>
    </div>
  );
}

export function ProductCatalog(props: ProductCatalogProps) {
  const {
    heading,
    breadcrumbLabel,
    scope,
    locale,
    currency,
    filters,
    dictionary,
  } = props;
  const { catalog } = dictionary;
  const resultsKey = `${currency}:${toQueryString(filters, scope)}`;

  return (
    <div className="space-y-6">
      <nav aria-label={catalog.breadcrumb}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {catalog.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {breadcrumbLabel}
          </li>
        </ol>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {heading}
      </h1>

      <Suspense key={resultsKey} fallback={<CatalogResultsSkeleton />}>
        <CatalogResults {...props} />
      </Suspense>
    </div>
  );
}
