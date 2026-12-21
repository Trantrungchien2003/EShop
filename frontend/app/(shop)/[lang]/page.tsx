import { Suspense } from "react";
import Link from "next/link";

import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

async function HomeCategories({
  locale,
  heading,
  onSaleLabel,
}: {
  locale: Locale;
  heading: string;
  onSaleLabel: string;
}) {
  const categories = await getMenuCategories();

  return (
    <nav aria-label={heading} className="pt-2">
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href={`/${locale}/on-sale`}
            className="inline-flex min-h-10 items-center rounded-lg border border-destructive/30 px-4 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {onSaleLabel}
          </Link>
        </li>
        {categories.map((category) => (
          <li key={category.id}>
            <Link
              href={`/${locale}/categories/${category[locale].slug}`}
              className="inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {category[locale].name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function HomeCategoriesSkeleton({
  locale,
  heading,
  onSaleLabel,
}: {
  locale: Locale;
  heading: string;
  onSaleLabel: string;
}) {
  return (
    <nav aria-label={heading} className="pt-2">
      <div className="flex flex-wrap gap-2">
        <Link
          href={`/${locale}/on-sale`}
          className="inline-flex min-h-10 items-center rounded-lg border border-destructive/30 px-4 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {onSaleLabel}
        </Link>
        <div
          className="h-10 w-32 animate-pulse rounded-lg bg-muted"
          aria-hidden="true"
        />
        <div
          className="h-10 w-36 animate-pulse rounded-lg bg-muted"
          aria-hidden="true"
        />
        <div
          className="h-10 w-28 animate-pulse rounded-lg bg-muted"
          aria-hidden="true"
        />
      </div>
    </nav>
  );
}

export default async function HomePage() {
  const locale = await getLocale();
  const { home, site } = await getDictionary();

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold tracking-tight">{home.title}</h1>
      <p className="text-muted-foreground">{site.description}</p>
      <Suspense
        fallback={
          <HomeCategoriesSkeleton
            locale={locale}
            heading={home.categoriesHeading}
            onSaleLabel={site.onSale}
          />
        }
      >
        <HomeCategories
          locale={locale}
          heading={home.categoriesHeading}
          onSaleLabel={site.onSale}
        />
      </Suspense>
    </section>
  );
}
