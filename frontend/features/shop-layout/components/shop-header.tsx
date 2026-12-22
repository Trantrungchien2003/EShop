import { Suspense } from "react";
import { cn } from "cn";
import { Boxes, PackageSearchIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";

import { AccountLink } from "./account-link";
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
      className="h-10 w-16 animate-pulse rounded-lg bg-white/15 motion-reduce:animate-none sm:w-40"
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
  bundleLabel,
}: {
  locale: Locale;
  navLabel: string;
  onSaleLabel: string;
  bundleLabel: string;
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
      bundleLabel={bundleLabel}
    />
  );
}

function CategoryNavSkeleton({
  locale,
  navLabel,
  onSaleLabel,
  bundleLabel,
}: {
  locale: Locale;
  navLabel: string;
  onSaleLabel: string;
  bundleLabel: string;
}) {
  return (
    <nav aria-label={navLabel} className="flex items-center gap-2 py-1">
      <Link
        href={`/${locale}/on-sale`}
        className="inline-flex min-h-10 shrink-0 items-center rounded-md px-3 text-sm font-medium whitespace-nowrap text-destructive transition-colors hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
      >
        {onSaleLabel}
      </Link>
      <Link
        href={`/${locale}/bundle-builder`}
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-primary transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
      >
        <Boxes className="size-4 shrink-0" aria-hidden="true" />
        {bundleLabel}
      </Link>
      {/* Clipped, so that the placeholders never make a phone screen scroll sideways. */}
      <div
        className="flex min-w-0 items-center gap-2 overflow-hidden"
        aria-hidden="true"
      >
        <div className="h-7 w-24 shrink-0 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        <div className="h-7 w-28 shrink-0 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
        <div className="h-7 w-20 shrink-0 animate-pulse rounded-md bg-muted motion-reduce:animate-none" />
      </div>
    </nav>
  );
}

function LogoMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="size-8 shrink-0"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M16 2 29 9.5v13L16 30 3 22.5v-13Z" fill="#a5d8ff" />
      <path d="M16 2 29 9.5 16 17 3 9.5Z" fill="#ffffff" />
      <path d="M16 17v13l13-7.5v-13Z" fill="#4dabf7" />
      <path
        d="m10 12.2 6 3.5 6-3.5"
        fill="none"
        stroke="#1971c2"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export async function ShopHeader() {
  const locale = await getLocale();
  const { site, footer } = await getDictionary();
  const otherLocale: Locale = locale === "vi" ? "en" : "vi";
  const searchLabels: SearchBoxLabels = {
    label: site.searchLabel,
    placeholder: site.searchPlaceholder,
    submit: site.searchSubmit,
  };

  return (
    <>
      {/* The blue bar stays at the top of the screen; from 1024px the category bar stays under it. */}
      <header className="sticky top-0 z-30 bg-primary text-white shadow-[0_6px_18px_-12px_rgb(11_37_69/0.35)] lg:shadow-none">
        <div className="page-width flex flex-wrap items-center justify-between gap-x-1.5 gap-y-2.5 py-2.5 sm:gap-x-2 lg:h-[68px] lg:flex-nowrap lg:gap-5 lg:py-0">
          <Link
            href={`/${locale}`}
            className="order-1 inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md text-xl font-extrabold tracking-tight focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none sm:gap-2"
          >
            <LogoMark />
            {site.name}
          </Link>

          <div className="order-3 w-full lg:order-2 lg:max-w-2xl lg:min-w-0 lg:flex-1">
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

          <div className="order-2 flex min-w-0 items-center gap-1 lg:order-3 lg:shrink-0 lg:gap-2">
            <Suspense fallback={<RegionSelectSkeleton />}>
              <RegionSelectServer
                labels={{
                  deliverTo: site.deliverTo,
                  vn: site.regionVn,
                  international: site.regionInternational,
                }}
              />
            </Suspense>

            <Link
              href={`/${locale}/order-tracking`}
              className="hidden min-h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-lg px-2 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none sm:inline-flex lg:px-3"
            >
              <PackageSearchIcon className="size-5" aria-hidden="true" />
              <span className="sr-only xl:not-sr-only">
                {footer.orderTracking}
              </span>
            </Link>

            <AccountLink
              locale={locale}
              labels={{
                signIn: site.signIn,
                register: site.register,
                account: site.account,
                signInOrRegister: site.signInOrRegister,
              }}
            />

            <CartLink
              locale={locale}
              labels={{
                short: site.cart,
                empty: site.cart,
                singular: site.cartWithCountSingular,
                plural: site.cartWithCountPlural,
              }}
            />

            <Suspense
              fallback={
                <Link
                  href={`/${otherLocale}`}
                  hrefLang={otherLocale}
                  aria-label={site.switchLanguage}
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "min-h-10 min-w-10 font-semibold text-white hover:bg-white/15 hover:text-white",
                  )}
                >
                  {otherLocale.toUpperCase()}
                </Link>
              }
            >
              <LanguageSwitcherServer
                locale={locale}
                label={site.switchLanguage}
              />
            </Suspense>
          </div>
        </div>
      </header>

      <div className="border-b border-border bg-white shadow-[0_6px_18px_-12px_rgb(11_37_69/0.35)] lg:sticky lg:top-[68px] lg:z-20">
        <div className="page-width">
          <Suspense
            fallback={
              <CategoryNavSkeleton
                locale={locale}
                navLabel={site.categoriesNav}
                onSaleLabel={site.onSale}
                bundleLabel={site.bundleBuilder}
              />
            }
          >
            <CategoryNavServer
              locale={locale}
              navLabel={site.categoriesNav}
              onSaleLabel={site.onSale}
              bundleLabel={site.bundleBuilder}
            />
          </Suspense>
        </div>
      </div>
    </>
  );
}
