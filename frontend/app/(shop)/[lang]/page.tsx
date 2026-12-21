import { Suspense } from "react";

import { HomeCategories } from "@/features/home/components/home-categories";
import { HomeCategoryRows } from "@/features/home/components/home-category-rows";
import { HomeHero } from "@/features/home/components/home-hero";
import { HomeIndustries } from "@/features/home/components/home-industries";
import { HomeOnSale } from "@/features/home/components/home-on-sale";
import {
  HomeCategoriesSkeleton,
  HomeCategoryRowsSkeleton,
  HomeOnSaleSkeleton,
} from "@/features/home/components/home-skeletons";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

export default async function HomePage() {
  const [locale, { catalog, home, product, site }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <>
      <HomeHero
        locale={locale}
        title={home.title}
        description={home.heroDescription}
        shopProductsLabel={home.shopProducts}
        onSaleLabel={site.onSale}
      />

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
        />
      </Suspense>

      <Suspense fallback={<HomeCategoryRowsSkeleton />}>
        <HomeCategoryRows
          locale={locale}
          seeAllLabel={home.seeAll}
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
    </>
  );
}
