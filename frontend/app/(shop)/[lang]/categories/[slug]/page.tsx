import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ProductCatalog } from "@/features/catalog/components/product-catalog";
import { CatalogPageSkeleton } from "@/features/catalog/components/catalog-skeleton";
import {
  readCatalogFilters,
  toQueryString,
} from "@/features/catalog/catalog-filters";
import { getCategories } from "@/lib/catalog/get-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

type CategoryPageProps = PageProps<"/[lang]/categories/[slug]">;

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const locale = await getLocale();
  const { slug } = await params;
  const [categories, dictionary] = await Promise.all([
    getCategories(),
    getDictionary(),
  ]);

  const category = categories.find((item) => item[locale].slug === slug);
  if (!category) return {};

  const name = category[locale].name;
  return {
    title: name,
    description: dictionary.catalog.categoryDescription.replace("{name}", name),
    alternates: {
      canonical: `/${locale}/categories/${category[locale].slug}`,
      languages: {
        vi: `/vi/categories/${category.vi.slug}`,
        en: `/en/categories/${category.en.slug}`,
      },
    },
  };
}

async function CategoryPageContent({
  params,
  searchParams,
}: CategoryPageProps) {
  const locale = await getLocale();
  const otherLocale: Locale = locale === "vi" ? "en" : "vi";
  const [{ slug }, resolvedSearchParams, categories, dictionary, region] =
    await Promise.all([
      params,
      searchParams,
      getCategories(),
      getDictionary(),
      getRegion(),
    ]);

  const currency = getCurrency(region);
  const filters = readCatalogFilters(resolvedSearchParams, currency);

  const category = categories.find((item) => item[locale].slug === slug);
  if (!category) {
    const otherMatch = categories.find(
      (item) => item[otherLocale].slug === slug,
    );
    if (otherMatch) {
      redirect(
        `/${locale}/categories/${otherMatch[locale].slug}${toQueryString(filters)}`,
      );
    }
    notFound();
  }

  const categoryName = category[locale].name;

  return (
    <ProductCatalog
      basePath={`/${locale}/categories/${category[locale].slug}`}
      heading={categoryName}
      breadcrumbLabel={categoryName}
      scope={{ categoryId: category.id }}
      filters={filters}
      locale={locale}
      currency={currency}
      dictionary={dictionary}
    />
  );
}

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <Suspense fallback={<CatalogPageSkeleton />}>
      <CategoryPageContent {...props} />
    </Suspense>
  );
}
