import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { HomeArticles } from "@/features/home/components/home-articles";
import { HomeBrands } from "@/features/home/components/home-brands";
import { HomeCategorySections } from "@/features/home/components/home-category-sections";
import { HomeConsultation } from "@/features/home/components/home-consultation";
import { HomeFeatured } from "@/features/home/components/home-featured";
import { HomeHero } from "@/features/home/components/home-hero";
import { HomeIndustries } from "@/features/home/components/home-industries";
import { HomeSaleStrip } from "@/features/home/components/home-sale-strip";
import {
  HomeCategorySectionsSkeleton,
  HomeConsultationFormSkeleton,
  HomeFeaturedSkeleton,
  HomeHeroSkeleton,
} from "@/features/home/components/home-skeletons";
import { LeadForm } from "@/features/leads/components/lead-form";
import { getInternationalCountries } from "@/features/leads/countries";
import type { LeadFormLabels } from "@/features/leads/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { buildStoreJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getRegion } from "@/lib/region/get-region";
import { buildSharedAlternates, getSiteUrl } from "@/lib/site-url";
import { getPublicStore } from "@/lib/store/get-public-store";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();

  return {
    alternates: buildSharedAlternates(locale),
  };
}

async function HomeStoreJsonLd({
  locale,
  fallbackName,
}: {
  locale: Locale;
  fallbackName: string;
}) {
  const store = await getPublicStore();
  const jsonLd = buildStoreJsonLd({
    fallbackName,
    locale,
    siteUrl: getSiteUrl(),
    store,
  });

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
    />
  );
}

async function HomeConsultationForm({
  locale,
  labels,
}: {
  locale: Locale;
  labels: LeadFormLabels;
}) {
  const region = await getRegion();
  const countries =
    region === "international" ? getInternationalCountries(locale) : [];

  return (
    <FreshContent>
      <LeadForm
        key={region}
        locale={locale}
        region={region}
        source="consultationForm"
        countries={countries}
        labels={labels}
      />
    </FreshContent>
  );
}

export default async function HomePage() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);
  const { articles, catalog, home, leads, product, site } = dictionary;

  return (
    <>
      <Suspense fallback={<HomeHeroSkeleton />}>
        <HomeHero locale={locale} dictionary={dictionary} />
      </Suspense>

      <Suspense fallback={null}>
        <HomeStoreJsonLd locale={locale} fallbackName={site.name} />
      </Suspense>

      <Suspense fallback={null}>
        <HomeSaleStrip
          locale={locale}
          heading={site.onSale}
          seeAllLabel={home.seeAll}
          countSingular={home.saleStripCountSingular}
          countPlural={home.saleStripCount}
          originalPriceLabel={product.originalPrice}
          countdownLabels={{ endsIn: home.saleEndsIn, ...home.countdown }}
        />
      </Suspense>

      <Suspense fallback={<HomeFeaturedSkeleton />}>
        <HomeFeatured
          locale={locale}
          heading={home.featuredHeading}
          productLabels={product}
          labels={{
            tabsLabel: home.featuredTabsLabel,
            onSaleTab: home.featuredOnSaleTab,
            bestSellersTab: home.featuredBestSellersTab,
            newArrivalsTab: home.featuredNewArrivalsTab,
            onSalePromo: home.featuredOnSalePromo,
            bestSellersPromo: home.featuredBestSellersPromo,
            newArrivalsPromo: home.featuredNewArrivalsPromo,
            exploreCategoryBadge: home.featuredExploreCategoryBadge,
            exploreCategoryAction: home.featuredExploreCategoryAction,
            countSingular: catalog.productCountSingular,
            countPlural: catalog.productCountPlural,
            categoryFilterLabel: home.categoryFilterLabel,
            allCategories: home.allCategoriesChip,
            seeAll: home.seeAll,
            carouselPrevious: home.carouselPrevious,
            carouselNext: home.carouselNext,
          }}
        />
      </Suspense>

      <Suspense fallback={<HomeCategorySectionsSkeleton />}>
        <HomeCategorySections
          locale={locale}
          productLabels={product}
          labels={{
            seeAll: home.seeAll,
            seeAllCategory: home.seeAllCategory,
            countSingular: catalog.productCountSingular,
            countPlural: catalog.productCountPlural,
            carouselPrevious: home.carouselPrevious,
            carouselNext: home.carouselNext,
          }}
        />
      </Suspense>

      <HomeIndustries
        locale={locale}
        heading={home.industriesHeading}
        description={home.industriesDescription}
        industries={home.industries}
      />

      <Suspense fallback={null}>
        <HomeBrands
          locale={locale}
          heading={home.brandsHeading}
          countSingular={catalog.productCountSingular}
          countPlural={catalog.productCountPlural}
        />
      </Suspense>

      <Suspense fallback={null}>
        <HomeArticles
          locale={locale}
          heading={home.articlesHeading}
          seeAllLabel={home.seeAll}
          labels={articles}
        />
      </Suspense>

      <HomeConsultation
        locale={locale}
        heading={home.consultationHeading}
        description={home.consultationDescription}
        benefits={home.consultationBenefits}
        servicesLabel={home.servicesLabel}
        services={home.services}
        quoteLinkLabel={home.consultationQuoteLink}
      >
        <Suspense fallback={<HomeConsultationFormSkeleton />}>
          <HomeConsultationForm locale={locale} labels={leads} />
        </Suspense>
      </HomeConsultation>
    </>
  );
}
