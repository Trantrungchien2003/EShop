import { Suspense } from "react";
import Link from "next/link";

import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

async function FooterCategories({
  locale,
  heading,
}: {
  locale: Locale;
  heading: string;
}) {
  const categories = await getMenuCategories();
  if (categories.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-white">{heading}</h2>
      <nav aria-label={heading}>
        <ul className="space-y-1">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/${locale}/categories/${category[locale].slug}`}
                className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
              >
                {category[locale].name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

function FooterCategoriesSkeleton({ heading }: { heading: string }) {
  return (
    <div className="space-y-3" aria-busy="true">
      <h2 className="text-sm font-semibold text-white">{heading}</h2>
      <div className="space-y-2.5 pt-1" aria-hidden="true">
        <div className="h-4 w-32 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-36 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-28 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
        <div className="h-4 w-40 animate-pulse rounded bg-white/15 motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export async function ShopFooter() {
  const [locale, { footer, site }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <footer className="bg-[oklch(0.20_0.06_260)] text-white">
      <div className="page-width py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-2 sm:col-span-2 lg:col-span-5">
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center text-lg font-bold text-white focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:min-h-8"
            >
              {site.name}
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-white/80">
              {site.description}
            </p>
          </div>

          <div className="lg:col-span-4">
            <Suspense
              fallback={
                <FooterCategoriesSkeleton heading={footer.categoriesHeading} />
              }
            >
              <FooterCategories
                locale={locale}
                heading={footer.categoriesHeading}
              />
            </Suspense>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h2 className="text-sm font-semibold text-white">
              {footer.linksHeading}
            </h2>
            <nav aria-label={footer.linksHeading}>
              <ul className="space-y-1">
                <li>
                  <Link
                    href={`/${locale}`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.home}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/on-sale`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {site.onSale}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/search`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.search}
                  </Link>
                </li>
                <li>
                  <Link
                    href={`/${locale}/order-tracking`}
                    className="inline-flex min-h-10 items-center text-sm text-white/80 transition-colors hover:text-white focus-visible:rounded focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                  >
                    {footer.orderTracking}
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6">
          <p className="text-sm text-white/75">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
