import { Suspense, type ReactNode } from "react";
import { cn } from "cn";
import { XIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { CategoryRailList } from "@/components/category-mega-menu";
import { Pagination } from "@/components/pagination";
import { ProductCard } from "@/components/product-card";
import { buttonVariants } from "@/components/ui/button";
import { getFromPublicApi } from "@/lib/api/public-api";
import { getMenuCategories } from "@/lib/catalog/get-categories";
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

  const [products, facets, categories] = await Promise.all([
    getFromPublicApi<CatalogProductPage>(`/api/products${apiQuery}`),
    getFromPublicApi<CatalogFilterFacets>(
      `/api/products/filters${filtersApiQuery}`,
    ),
    getMenuCategories(),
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

  const { catalog, pagination, product: productLabels, site } = dictionary;
  const activeCategoryId = "categoryId" in scope ? scope.categoryId : undefined;
  const activePath = "onSale" in scope ? `/${locale}/on-sale` : basePath;
  const railCategories = categories.map((category) => ({
    id: category.id,
    name: category[locale].name,
    slug: category[locale].slug,
    enSlug: category.en.slug,
  }));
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
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 tile-3d px-4 py-2.5">
        <p className="text-sm font-semibold text-muted-foreground">
          {countText}
        </p>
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
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
            >
              <span>{chip.label}</span>
              <XIcon className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          ))}
          <Link
            href={clearHref}
            className="inline-flex min-h-11 items-center rounded-md px-2 text-xs font-semibold text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
          >
            {catalog.clearAll}
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:items-start lg:gap-6 xl:grid-cols-[260px_1fr]">
        <aside aria-label={catalog.filters} className="min-w-0 space-y-4">
          {railCategories.length > 0 && (
            <div className="hidden tile-3d p-3 lg:block">
              <p className="mb-2 px-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                {site.categoriesButton}
              </p>
              <CategoryRailList
                categories={railCategories}
                locale={locale}
                activeCategoryId={activeCategoryId}
                activePath={activePath}
                labels={{
                  navLabel: site.categoriesNav,
                  onSale: site.onSale,
                  bundleBuilder: site.bundleShort,
                  quoteRequest: site.quoteShort,
                }}
              />
            </div>
          )}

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
            <div className="space-y-4 tile-3d px-6 py-12 text-center">
              <div className="space-y-2">
                <p className="text-base font-bold text-foreground">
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
                      "min-h-11 sm:min-h-9",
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
