import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { CatalogCategoryLinks } from "@/components/catalog-category-links";
import { readCatalogFilters } from "@/features/catalog/catalog-filters";
import { CatalogPageSkeleton } from "@/features/catalog/components/catalog-skeleton";
import { ProductCatalog } from "@/features/catalog/components/product-catalog";
import { readSearchQuery } from "@/lib/catalog/search-query";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";
import { buildSharedAlternates } from "@/lib/site-url";

type SearchPageProps = PageProps<"/[lang]/search">;

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const [locale, resolvedSearchParams, { search }] = await Promise.all([
    getLocale(),
    searchParams,
    getDictionary(),
  ]);
  const query = readSearchQuery(resolvedSearchParams);

  if (query) {
    return {
      title: search.resultsHeading.replace("{query}", () => query),
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  return {
    title: search.emptyHeading,
    alternates: buildSharedAlternates(locale, "/search"),
  };
}

async function SearchPageContent({ searchParams }: SearchPageProps) {
  const [locale, resolvedSearchParams, dictionary, region] = await Promise.all([
    getLocale(),
    searchParams,
    getDictionary(),
    getRegion(),
  ]);

  const query = readSearchQuery(resolvedSearchParams);

  if (!query) {
    const { catalog, search } = dictionary;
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
              {search.breadcrumb}
            </li>
          </ol>
        </nav>

        <section className="space-y-4">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {search.emptyHeading}
          </h1>
          <p className="text-muted-foreground">{search.emptyHint}</p>
          <CatalogCategoryLinks
            locale={locale}
            label={search.browseCategories}
          />
        </section>
      </div>
    );
  }

  const currency = getCurrency(region);
  const filters = readCatalogFilters(resolvedSearchParams, currency);
  const { catalog, search } = dictionary;

  return (
    <ProductCatalog
      basePath={`/${locale}/search`}
      heading={search.resultsHeading.replace("{query}", () => query)}
      breadcrumbLabel={search.breadcrumb}
      scope={{ search: query }}
      filters={filters}
      locale={locale}
      currency={currency}
      dictionary={dictionary}
      emptyState={{
        title: search.noResultsTitle.replace("{query}", () => query),
        description: search.noResultsTips,
        filteredTitle: catalog.emptyTitle,
        filteredDescription: search.emptyFilteredDescription,
        extra: (
          <CatalogCategoryLinks
            locale={locale}
            label={search.browseCategories}
            centered
          />
        ),
      }}
    />
  );
}

export default function SearchPage(props: SearchPageProps) {
  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <SearchPageContent {...props} />
    </Suspense>
  );
}
