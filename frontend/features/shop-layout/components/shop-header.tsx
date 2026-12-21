import { Suspense } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";

import { CartLink } from "./cart-link";
import { CategoryNav } from "./category-nav";
import { LanguageSwitcher } from "./language-switcher";
import { RegionSelect, type RegionSelectLabels } from "./region-select";
import { SearchBox, SearchBoxForm, type SearchBoxLabels } from "./search-box";

async function RegionSelectServer({ labels }: { labels: RegionSelectLabels }) {
  const region = await getRegion();
  return <RegionSelect region={region} labels={labels} />;
}

function RegionSelectSkeleton() {
  return (
    <div
      className="h-10 w-32 animate-pulse rounded-lg bg-muted sm:h-8 sm:w-40"
      aria-hidden="true"
    />
  );
}

async function LanguageSwitcherServer({
  locale,
  label,
}: {
  locale: Locale;
  label: string;
}) {
  const categories = await getMenuCategories();
  const slugPairs = categories.map((category) => ({
    vi: category.vi.slug,
    en: category.en.slug,
  }));
  return (
    <LanguageSwitcher locale={locale} label={label} categories={slugPairs} />
  );
}

async function CategoryNavServer({
  locale,
  navLabel,
  onSaleLabel,
}: {
  locale: Locale;
  navLabel: string;
  onSaleLabel: string;
}) {
  const categories = await getMenuCategories();
  const items = categories.map((category) => ({
    id: category.id,
    name: category[locale].name,
    slug: category[locale].slug,
  }));
  return (
    <CategoryNav
      categories={items}
      locale={locale}
      navLabel={navLabel}
      onSaleLabel={onSaleLabel}
    />
  );
}

function CategoryNavSkeleton({
  locale,
  navLabel,
  onSaleLabel,
}: {
  locale: Locale;
  navLabel: string;
  onSaleLabel: string;
}) {
  return (
    <nav aria-label={navLabel} className="flex items-center gap-2 py-1">
      <Link
        href={`/${locale}/on-sale`}
        className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-destructive transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
      >
        {onSaleLabel}
      </Link>
      <div className="flex items-center gap-2" aria-hidden="true">
        <div className="h-7 w-24 animate-pulse rounded-md bg-muted" />
        <div className="h-7 w-28 animate-pulse rounded-md bg-muted" />
        <div className="h-7 w-20 animate-pulse rounded-md bg-muted" />
      </div>
    </nav>
  );
}

export async function ShopHeader() {
  const locale = await getLocale();
  const { site } = await getDictionary();
  const otherLocale: Locale = locale === "vi" ? "en" : "vi";
  const searchLabels: SearchBoxLabels = {
    label: site.searchLabel,
    placeholder: site.searchPlaceholder,
    submit: site.searchSubmit,
  };

  return (
    <header className="border-b border-border bg-background">
      <div className="page-width flex flex-wrap items-center justify-between gap-x-2 gap-y-2 py-2 sm:h-14 sm:flex-nowrap sm:gap-4 sm:py-0">
        <Link
          href={`/${locale}`}
          className="order-1 inline-flex min-h-10 shrink-0 items-center text-lg font-bold text-primary focus-visible:rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
        >
          {site.name}
        </Link>

        <div className="order-3 w-full sm:order-2 sm:max-w-md sm:min-w-0 sm:flex-1">
          <Suspense
            fallback={
              <SearchBoxForm
                locale={locale}
                initialQuery=""
                labels={searchLabels}
              />
            }
          >
            <SearchBox locale={locale} labels={searchLabels} />
          </Suspense>
        </div>

        <div className="order-2 flex min-w-0 items-center gap-1.5 sm:order-3 sm:shrink-0 sm:gap-3">
          <Suspense fallback={<RegionSelectSkeleton />}>
            <RegionSelectServer
              labels={{
                deliverTo: site.deliverTo,
                vn: site.regionVn,
                international: site.regionInternational,
              }}
            />
          </Suspense>

          <CartLink
            locale={locale}
            labels={{
              empty: site.cart,
              singular: site.cartWithCountSingular,
              plural: site.cartWithCountPlural,
            }}
          />

          <Suspense
            fallback={
              <Button
                variant="ghost"
                className="min-h-10 min-w-10 sm:min-h-8 sm:min-w-8"
                nativeButton={false}
                render={
                  <Link
                    href={`/${otherLocale}`}
                    hrefLang={otherLocale}
                    aria-label={site.switchLanguage}
                  />
                }
              >
                {otherLocale.toUpperCase()}
              </Button>
            }
          >
            <LanguageSwitcherServer
              locale={locale}
              label={site.switchLanguage}
            />
          </Suspense>
        </div>
      </div>

      <div className="border-t border-border/60">
        <div className="page-width">
          <Suspense
            fallback={
              <CategoryNavSkeleton
                locale={locale}
                navLabel={site.categoriesNav}
                onSaleLabel={site.onSale}
              />
            }
          >
            <CategoryNavServer
              locale={locale}
              navLabel={site.categoriesNav}
              onSaleLabel={site.onSale}
            />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
