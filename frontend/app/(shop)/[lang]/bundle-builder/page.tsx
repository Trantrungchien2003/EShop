import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { BundleBuilder } from "@/features/bundles/components/bundle-builder";
import {
  BundleBuilderPageSkeleton,
  BundleBuilderSkeleton,
} from "@/features/bundles/components/bundle-builder-skeleton";
import { getBundleCategories } from "@/features/bundles/get-bundle-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";
import { buildSharedAlternates } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { bundles }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return {
    title: bundles.title,
    description: bundles.description,
    alternates: buildSharedAlternates(locale, "/bundle-builder"),
  };
}

async function BundleBuilderPageContent() {
  const [locale, dictionary, region] = await Promise.all([
    getLocale(),
    getDictionary(),
    getRegion(),
  ]);

  const currency = getCurrency(region);
  const categories = await getBundleCategories(locale, currency);
  const { bundles, catalog, product, quotePdf } = dictionary;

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
            {bundles.breadcrumb}
          </li>
        </ol>
      </nav>

      <div className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {bundles.title}
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {bundles.intro}
        </p>
      </div>

      <Suspense fallback={<BundleBuilderSkeleton />}>
        <BundleBuilder
          locale={locale}
          currency={currency}
          categories={categories}
          labels={{
            ...bundles,
            productQuoteOnly: product.quoteOnly,
            originalPrice: product.originalPrice,
          }}
          quotePdfLabels={quotePdf}
        />
      </Suspense>
    </div>
  );
}

export default function BundleBuilderPage() {
  return (
    <Suspense fallback={<BundleBuilderPageSkeleton />}>
      <BundleBuilderPageContent />
    </Suspense>
  );
}
