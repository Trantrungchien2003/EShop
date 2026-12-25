import { Suspense } from "react";
import { cn } from "cn";
import Link from "next/link";

import { AchoenLogo } from "@/components/achoen-logo";
import { LogoLink } from "@/components/logo-link";
import { ThemeSwitch } from "@/components/theme-switch";
import { buttonVariants } from "@/components/ui/button";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getMegaMenuCategories } from "@/lib/catalog/get-catalog-data";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { AccountLink } from "./account-link";
import { CartLink } from "./cart-link";
import {
  HeaderCategoryMenu,
  HeaderCategoryMenuFallback,
  type HeaderCategoryMenuLabels,
} from "./header-category-menu";
import { LanguageSwitcher } from "./language-switcher";
import { RegionSelect, type RegionSelectLabels } from "./region-select";
import { SearchBox, SearchBoxForm, type SearchBoxLabels } from "./search-box";
import { UtilityStrip } from "./utility-strip";

async function RegionSelectServer({ labels }: { labels: RegionSelectLabels }) {
  const region = await getRegion();
  return <RegionSelect region={region} labels={labels} />;
}

function RegionSelectSkeleton() {
  return (
    <div
      className="h-11 w-14 shrink-0 animate-pulse rounded-[10px] bg-white/15 motion-reduce:animate-none sm:h-10 sm:w-36"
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

async function HeaderCategoryMenuServer({
  locale,
  labels,
}: {
  locale: Locale;
  labels: HeaderCategoryMenuLabels;
}) {
  const region = await getRegion();
  const currency = getCurrency(region);
  const categories = await getMegaMenuCategories(locale, currency);

  return (
    <HeaderCategoryMenu
      categories={categories}
      locale={locale}
      currency={currency}
      labels={labels}
    />
  );
}

export async function ShopHeader() {
  const locale = await getLocale();
  const { account, site, footer, product } = await getDictionary();
  const otherLocale: Locale = locale === "vi" ? "en" : "vi";
  const searchLabels: SearchBoxLabels = {
    label: site.searchLabel,
    placeholder: site.searchPlaceholder,
    submit: site.searchSubmit,
  };
  const menuLabels: HeaderCategoryMenuLabels = {
    buttonLabel: site.categoriesButton,
    closeLabel: site.closeMenu,
    navLabel: site.categoriesNav,
    onSale: site.onSale,
    bundleBuilder: site.bundleShort,
    quoteRequest: site.quoteShort,
    quickFilters: site.quickFilters,
    brands: site.brands,
    featured: site.featured,
    viewAll: site.viewAllCategory,
    quoteOnly: product.quoteOnly,
    originalPrice: product.originalPrice,
    orderTracking: footer.orderTracking,
  };

  return (
    <>
      <UtilityStrip
        locale={locale}
        labels={{
          navLabel: site.quickLinksNav,
          orderTracking: footer.orderTracking,
          warrantyCheck: footer.warrantyCheck,
          quoteRequest: footer.quoteRequest,
          bundleBuilder: site.bundleBuilder,
          callStore: site.callStore,
        }}
      />

      {/* Sticky Brand Red header: logo, Categories mega menu, Deliver to, search, cart, account, theme, language. */}
      <header className="shop-sticky-header sticky top-0 z-40 bg-primary text-white shadow-[0_4px_12px_-6px_rgb(0_0_0/0.28)]">
        <div className="page-width flex flex-wrap items-center justify-between gap-x-1 gap-y-2 py-2.5 sm:gap-x-2 lg:h-[68px] lg:flex-nowrap lg:gap-3 lg:py-0 xl:gap-4">
          <LogoLink
            href={`/${locale}`}
            className="achoen-logo-trigger order-1 inline-flex min-h-11 shrink-0 items-center rounded-xl focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-primary focus-visible:outline-none sm:min-h-10"
          >
            <AchoenLogo className="h-[30px] w-auto min-[400px]:h-10 sm:h-11 lg:h-[52px]" />
            <span className="sr-only">{site.name}</span>
          </LogoLink>

          <div className="order-3 flex w-full min-w-0 items-center gap-2 lg:order-2 lg:w-auto lg:flex-1 lg:gap-3">
            <Suspense
              fallback={
                <HeaderCategoryMenuFallback label={site.categoriesButton} />
              }
            >
              <HeaderCategoryMenuServer locale={locale} labels={menuLabels} />
            </Suspense>

            <div className="hidden lg:block">
              <Suspense fallback={<RegionSelectSkeleton />}>
                <RegionSelectServer
                  labels={{
                    deliverTo: site.deliverTo,
                    vn: site.regionVn,
                    international: site.regionInternational,
                  }}
                />
              </Suspense>
            </div>

            <div className="min-w-0 flex-1">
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
          </div>

          <div className="order-2 flex min-w-0 items-center gap-0 sm:gap-1 lg:order-3 lg:shrink-0 lg:gap-1.5">
            <div className="lg:hidden">
              <Suspense fallback={<RegionSelectSkeleton />}>
                <RegionSelectServer
                  labels={{
                    deliverTo: site.deliverTo,
                    vn: site.regionVn,
                    international: site.regionInternational,
                  }}
                />
              </Suspense>
            </div>

            <CartLink
              locale={locale}
              labels={{
                short: site.cart,
                empty: site.cart,
                singular: site.cartWithCountSingular,
                plural: site.cartWithCountPlural,
              }}
            />

            <AccountLink
              locale={locale}
              labels={{
                signIn: site.signIn,
                register: site.register,
                account: site.account,
                accountMenu: site.accountMenu,
                wishlist: site.wishlist,
                signOut: account.signOut,
                signingOut: account.signingOut,
                signInOrRegister: site.signInOrRegister,
              }}
            />

            <ThemeSwitch
              label={site.themeSwitch}
              className="focus-visible:outline-white max-sm:[--toggle-size:7.8px]"
            />

            <Suspense
              fallback={
                <Link
                  href={`/${otherLocale}`}
                  hrefLang={otherLocale}
                  aria-label={site.switchLanguage}
                  className={cn(
                    buttonVariants({ variant: "ghost" }),
                    "min-h-11 min-w-11 font-semibold text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/75 sm:min-h-10 sm:min-w-10",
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
    </>
  );
}
