import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { HomeBestSellers } from "@/features/home/components/home-best-sellers";
import { HomeCategories } from "@/features/home/components/home-categories";
import { HomeCategoryRows } from "@/features/home/components/home-category-rows";
import { HomeConsultation } from "@/features/home/components/home-consultation";
import { HomeHero } from "@/features/home/components/home-hero";
import { HomeIndustries } from "@/features/home/components/home-industries";
import { HomeOnSale } from "@/features/home/components/home-on-sale";
import {
  HomeBestSellerBanner,
  HomeQuoteBanner,
} from "@/features/home/components/home-side-banners";
import {
  HomeCategoriesSkeleton,
  HomeCategoryRowsSkeleton,
  HomeConsultationFormSkeleton,
  HomeOnSaleSkeleton,
  HomeSideBannerSkeleton,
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
  const [locale, { catalog, home, leads, product, productDetail, site }] =
    await Promise.all([getLocale(), getDictionary()]);

  return (
    <>
      <HomeHero
        locale={locale}
        title={home.title}
        description={home.heroDescription}
        shopProductsLabel={home.shopProducts}
        onSaleLabel={site.onSale}
        servicesLabel={home.servicesLabel}
        services={home.services}
        sideBanners={
          <>
            <Suspense fallback={<HomeSideBannerSkeleton />}>
              <HomeBestSellerBanner
                locale={locale}
                labels={home.bestSellerBanner}
                viewLabel={home.viewProduct}
                quoteOnlyLabel={product.quoteOnly}
                tracking={home.trackingBanner}
              />
            </Suspense>
            <HomeQuoteBanner locale={locale} labels={home.quoteBanner} />
          </>
        }
      />

      <Suspense fallback={null}>
        <HomeStoreJsonLd locale={locale} fallbackName={site.name} />
      </Suspense>

      <Suspense fallback={<HomeCategoriesSkeleton />}>
        <HomeCategories
          locale={locale}
          heading={home.categoriesHeading}
          countSingular={catalog.productCountSingular}
          countPlural={catalog.productCountPlural}
        />
      </Suspense>

      <Suspense fallback={<HomeOnSaleSkeleton />}>
        <HomeOnSale
          locale={locale}
          heading={site.onSale}
          description={home.onSaleDescription}
          seeAllLabel={home.seeAll}
          productLabels={product}
          viewLabel={home.viewProduct}
          savingsTemplate={productDetail.savings}
          countdownLabels={{ endsIn: home.saleEndsIn, ...home.countdown }}
        />
      </Suspense>

      <Suspense fallback={null}>
        <HomeBestSellers
          locale={locale}
          heading={home.bestSellersHeading}
          description={home.bestSellersDescription}
          productLabels={product}
        />
      </Suspense>

      <Suspense fallback={<HomeCategoryRowsSkeleton />}>
        <HomeCategoryRows
          locale={locale}
          heading={home.categoryTabsHeading}
          seeAllCategoryTemplate={home.seeAllCategory}
          productLabels={product}
        />
      </Suspense>

      <HomeIndustries
        locale={locale}
        heading={home.industriesHeading}
        description={home.industriesDescription}
        industries={home.industries}
      />

      <HomeConsultation
        locale={locale}
        heading={home.consultationHeading}
        description={home.consultationDescription}
        benefits={home.consultationBenefits}
        quoteLinkLabel={home.consultationQuoteLink}
      >
        <Suspense fallback={<HomeConsultationFormSkeleton />}>
          <HomeConsultationForm locale={locale} labels={leads} />
        </Suspense>
      </HomeConsultation>
    </>
  );
}
