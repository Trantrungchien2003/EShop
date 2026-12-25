import { Suspense } from "react";
import {
  ArrowRightIcon,
  BoxesIcon,
  ChevronRightIcon,
  FileDownIcon,
  FileTextIcon,
  HeadphonesIcon,
  PackageSearchIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";

import {
  CategoryMegaMenu,
  type CategoryMegaMenuLabels,
} from "@/components/category-mega-menu";
import { getFromPublicApi } from "@/lib/api/public-api";
import { getMegaMenuCategories } from "@/lib/catalog/get-catalog-data";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";
import { getPublicStore } from "@/lib/store/get-public-store";

import { getHomeOnSaleProducts } from "../get-home-products";
import { buildHeroSlides, type PublicBanner } from "../hero-slides";
import { HomeHeroBanner } from "./home-hero-banner";
import { HomeWelcomeCard } from "./home-welcome-card";

type HomeHeroProps = {
  locale: Locale;
  dictionary: Dictionary;
};

function WelcomeCardFallback() {
  return (
    <div className="space-y-3 tile-3d p-4" aria-hidden="true">
      <div className="h-9 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      <div className="grid grid-cols-2 gap-2">
        <div className="h-10 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
        <div className="h-10 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

/**
 * Home hero row:
 * - Desktop (>= 1280px): 3-column grid [220px category rail | center banner + 3 promo tiles | 260px welcome + links].
 * - Laptop (1024-1279px): 2-column grid [220px category rail | center banner + 3 promo tiles]; right links move below.
 * - Mobile/tablet (< 1024px): center banner + 3 promo tiles + horizontal quick-access chip row.
 */
export async function HomeHero({ locale, dictionary }: HomeHeroProps) {
  const { account, catalog, home, product, site } = dictionary;

  const region = await getRegion();
  const currency = getCurrency(region);

  const [categories, onSalePage, store, banners] = await Promise.all([
    getMegaMenuCategories(locale, currency),
    getHomeOnSaleProducts(locale, currency),
    getPublicStore(),
    getFromPublicApi<PublicBanner[]>(`/api/banners?language=${locale}`).catch(
      (error) => {
        unstable_rethrow(error);
        console.error("The home banners could not be loaded.", error);
        return [];
      },
    ),
  ]);

  const slides = buildHeroSlides({
    banners: banners ?? [],
    locale,
    currency,
    onSaleProducts: onSalePage.items,
    onSaleTotalCount: onSalePage.totalCount,
    categories: categories.map((category) => ({
      category,
      newestProduct: category.featuredProducts[0] ?? null,
      lowestPriceProduct: category.cheapestProduct,
    })),
    labels: {
      saleTitle: home.heroSaleTitle,
      saleSubtitle: home.heroSaleSubtitle,
      saleHeadline: home.heroSaleHeadline,
      saleCta: home.seeAll,
      priceFrom: home.heroPriceFrom,
      quoteOnly: product.quoteOnly,
      categoryCta: home.heroCategoryCta,
      productCountSingular: catalog.productCountSingular,
      productCountPlural: catalog.productCountPlural,
      saleCountSingular: home.saleStripCountSingular,
      saleCountPlural: home.saleStripCount,
    },
  });

  const storeName = store?.storeName?.trim() || site.name;

  const railLabels: CategoryMegaMenuLabels = {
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
  };

  const businessLinks = [
    {
      href: `/${locale}/quote-request`,
      label: home.businessLinks.bulkQuote,
      icon: FileTextIcon,
    },
    {
      href: `/${locale}/bundle-builder`,
      label: home.businessLinks.bundleBuilder,
      icon: BoxesIcon,
    },
    {
      href: `/${locale}/cart`,
      label: home.businessLinks.pdfQuote,
      icon: FileDownIcon,
    },
  ] as const;

  const supportLinks = [
    {
      href: `/${locale}/order-tracking`,
      label: home.supportLinks.orderTracking,
      icon: PackageSearchIcon,
    },
    {
      href: `/${locale}/policies/warranty`,
      label: home.supportLinks.warranty,
      icon: ShieldCheckIcon,
    },
    {
      href: `/${locale}/contact`,
      label: home.supportLinks.contact,
      icon: HeadphonesIcon,
    },
  ] as const;

  const allQuickLinks = [...businessLinks, ...supportLinks];

  return (
    <section aria-labelledby="home-hero-title" className="space-y-4">
      <h1 id="home-hero-title" className="sr-only">
        {home.title}
      </h1>

      <div className="relative grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-stretch xl:grid-cols-[220px_minmax(0,1fr)_260px]">
        {/* 3a. Left category rail + flyout panel over center and right columns (desktop >= 1024px). */}
        <div className="hidden lg:block">
          <CategoryMegaMenu
            categories={categories}
            locale={locale}
            currency={currency}
            labels={railLabels}
            mode="rail"
          />
        </div>

        {/* 3b. Center banner (labelled tabs + slide area) and 3 small promo tiles below. */}
        <div className="flex min-w-0 flex-col gap-3">
          <HomeHeroBanner
            locale={locale}
            slides={slides}
            fallbackTitle={home.title}
            fallbackDescription={home.heroDescription}
            fallbackShopLabel={home.shopProducts}
            fallbackOnSaleLabel={site.onSale}
            labels={{
              tabsLabel: home.heroTabsLabel,
              previousSlide: home.heroPreviousSlide,
              nextSlide: home.heroNextSlide,
            }}
            countdownLabels={{ endsIn: home.saleEndsIn, ...home.countdown }}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {/* Tile 1: Bundle builder */}
            <Link
              href={`/${locale}/bundle-builder`}
              className="group flex min-h-24 items-center gap-3 tile-3d p-3.5 transition-[border-color,box-shadow,translate] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/30 hover:shadow-[0_10px_22px_-12px_rgb(15_41_66/0.15)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:hover:border-primary-text/30 dark:hover:shadow-[0_10px_24px_-12px_rgb(215_0_24/0.3)]"
            >
              <span
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white"
                aria-hidden="true"
              >
                <BoxesIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="block truncate text-sm font-bold text-foreground group-hover:text-primary-text">
                  {home.bundleBanner.title}
                </span>
                <span className="line-clamp-2 block text-xs leading-snug text-muted-foreground">
                  {home.bundleBanner.text}
                </span>
              </span>
            </Link>

            {/* Tile 2: Quote request / Kiosk (reuses quoteBanner text & kiosk cut-out) */}
            <Link
              href={`/${locale}/quote-request`}
              className="group relative flex min-h-24 items-center gap-2 overflow-hidden tile-3d bg-[linear-gradient(135deg,var(--card)_0%,var(--accent)_100%)] p-3.5 transition-[border-color,box-shadow,translate] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/30 hover:shadow-[0_10px_22px_-12px_rgb(15_41_66/0.15)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:hover:border-primary-text/30 dark:hover:shadow-[0_10px_24px_-12px_rgb(215_0_24/0.3)]"
            >
              <span className="min-w-0 flex-1 space-y-0.5 pr-12">
                <span className="block truncate text-sm font-bold text-foreground group-hover:text-primary-text">
                  {home.quoteBanner.title}
                </span>
                <span className="line-clamp-2 block text-xs leading-snug text-muted-foreground">
                  {home.quoteBanner.text}
                </span>
              </span>
              <span
                className="pointer-events-none absolute right-2 bottom-0 flex h-[86%] w-12 items-end justify-center dark:bottom-1.5 dark:rounded-xl dark:bg-image-well dark:p-1"
                aria-hidden="true"
              >
                <Image
                  src="/images/home/pos-k2102.webp"
                  alt=""
                  width={391}
                  height={720}
                  sizes="48px"
                  className="h-full w-auto object-contain drop-shadow-[0_6px_8px_rgb(0_0_0/0.16)]"
                />
              </span>
            </Link>

            {/* Tile 3: Order tracking (reuses trackingBanner text) */}
            <Link
              href={`/${locale}/order-tracking`}
              className="group flex min-h-24 items-center gap-3 tile-3d p-3.5 transition-[border-color,box-shadow,translate] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/30 hover:shadow-[0_10px_22px_-12px_rgb(15_41_66/0.15)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:hover:border-primary-text/30 dark:hover:shadow-[0_10px_24px_-12px_rgb(215_0_24/0.3)]"
            >
              <span
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary-text"
                aria-hidden="true"
              >
                <PackageSearchIcon className="size-5" />
              </span>
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex items-center gap-1 text-sm font-bold text-foreground group-hover:text-primary-text">
                  <span className="truncate">{home.trackingBanner.title}</span>
                  <ArrowRightIcon
                    className="size-3.5 shrink-0 transition-[translate] duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </span>
                <span className="line-clamp-2 block text-xs leading-snug text-muted-foreground">
                  {home.trackingBanner.text}
                </span>
              </span>
            </Link>
          </div>
        </div>

        {/* 3c. Right column (desktop >= 1280px): welcome card + Business / Support links. */}
        <aside
          aria-label={home.quickAccessLabel}
          className="hidden xl:flex xl:flex-col xl:gap-3"
        >
          <Suspense fallback={<WelcomeCardFallback />}>
            <HomeWelcomeCard
              locale={locale}
              storeName={storeName}
              labels={{
                guestGreeting: home.welcomeGuest,
                guestHint: home.welcomeGuestHint,
                signedInGreeting: account.greeting,
                signIn: site.signIn,
                register: site.register,
                orders: home.welcomeOrders,
                account: site.account,
              }}
            />
          </Suspense>

          <div className="flex flex-1 flex-col justify-between divide-y divide-border overflow-hidden tile-3d">
            <div className="p-3.5">
              <p className="mb-1.5 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                {home.businessLinksHeading}
              </p>
              <ul className="space-y-0.5">
                {businessLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group flex min-h-9 items-center justify-between gap-2 rounded-lg px-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon
                            className="size-4 shrink-0 text-primary-text"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ChevronRightIcon
                          className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary-text"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="p-3.5">
              <p className="mb-1.5 text-[11px] font-bold tracking-wide text-muted-foreground uppercase">
                {home.supportLinksHeading}
              </p>
              <ul className="space-y-0.5">
                {supportLinks.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group flex min-h-9 items-center justify-between gap-2 rounded-lg px-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon
                            className="size-4 shrink-0 text-primary-text"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.label}</span>
                        </span>
                        <ChevronRightIcon
                          className="size-3.5 shrink-0 text-muted-foreground group-hover:text-primary-text"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </aside>
      </div>

      {/* 4. Below 1280px: horizontal chip row containing the right column's links (scrolls inside itself only). */}
      <nav aria-label={home.quickAccessLabel} className="min-w-0 xl:hidden">
        <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1.5">
          {allQuickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-xs font-semibold whitespace-nowrap text-foreground shadow-2xs transition-[border-color,background-color,color,translate] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/40 hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:border-primary/60 active:bg-primary/15 active:text-primary-hover-text motion-safe:active:translate-y-px motion-reduce:transition-none sm:min-h-10 dark:hover:border-primary-text/45 dark:active:bg-primary/25"
                >
                  <Icon
                    className="size-4 shrink-0 text-primary-text"
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </section>
  );
}
