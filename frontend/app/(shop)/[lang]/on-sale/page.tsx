import { Suspense } from "react";
import type { Metadata } from "next";

import { readCatalogFilters } from "@/features/catalog/catalog-filters";
import { CatalogPageSkeleton } from "@/features/catalog/components/catalog-skeleton";
import { ProductCatalog } from "@/features/catalog/components/product-catalog";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

type OnSalePageProps = PageProps<"/[lang]/on-sale">;

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { onSale }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return {
    title: onSale.heading,
    description: onSale.description,
    alternates: {
      canonical: `/${locale}/on-sale`,
      languages: {
        vi: "/vi/on-sale",
        en: "/en/on-sale",
      },
    },
  };
}

async function OnSalePageContent({ searchParams }: OnSalePageProps) {
  const [locale, resolvedSearchParams, dictionary, region] = await Promise.all([
    getLocale(),
    searchParams,
    getDictionary(),
    getRegion(),
  ]);

  const currency = getCurrency(region);
  const filters = readCatalogFilters(resolvedSearchParams, currency);
  const { catalog, onSale } = dictionary;

  return (
    <ProductCatalog
      basePath={`/${locale}/on-sale`}
      heading={onSale.heading}
      breadcrumbLabel={onSale.heading}
      scope={{ onSale: true }}
      filters={filters}
      locale={locale}
      currency={currency}
      dictionary={dictionary}
      emptyState={{
        title: onSale.emptyTitle,
        filteredTitle: catalog.emptyTitle,
        filteredDescription: onSale.emptyFilteredDescription,
      }}
    />
  );
}

export default function OnSalePage(props: OnSalePageProps) {
  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <OnSalePageContent {...props} />
    </Suspense>
  );
}
