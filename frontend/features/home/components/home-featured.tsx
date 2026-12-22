import type { ProductCardLabels } from "@/components/product-card";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { buildFeaturedTabs } from "../featured-tabs";
import {
  getHomeBestSellers,
  getHomeCategoryProducts,
  getHomeNewestProducts,
  getHomeOnSaleProducts,
} from "../get-home-products";
import { HomeFeaturedTabs } from "./home-featured-tabs";

type HomeFeaturedProps = {
  locale: Locale;
  heading: string;
  productLabels: ProductCardLabels;
  labels: {
    tabsLabel: string;
    onSaleTab: string;
    bestSellersTab: string;
    newArrivalsTab: string;
    categoryFilterLabel: string;
    allCategories: string;
    seeAll: string;
    carouselPrevious: string;
    carouselNext: string;
  };
};

export async function HomeFeatured({
  locale,
  heading,
  productLabels,
  labels,
}: HomeFeaturedProps) {
  const region = await getRegion();
  const currency = getCurrency(region);

  const [categories, onSalePage, bestSellers, newestPage] = await Promise.all([
    getMenuCategories(),
    getHomeOnSaleProducts(locale, currency),
    getHomeBestSellers(locale),
    getHomeNewestProducts(locale, currency),
  ]);

  const categoryPages = await Promise.all(
    categories.map((category) =>
      getHomeCategoryProducts(locale, category.id, currency),
    ),
  );

  const tabs = buildFeaturedTabs({
    locale,
    onSaleProducts: onSalePage.items,
    bestSellers,
    newestProducts: newestPage.items,
    categories: categories.map((category, index) => ({
      id: category.id,
      name: category[locale].name,
      slug: category[locale].slug,
      products: categoryPages[index]?.items ?? [],
    })),
    labels: {
      onSale: labels.onSaleTab,
      bestSellers: labels.bestSellersTab,
      newest: labels.newArrivalsTab,
    },
  });

  if (tabs.length === 0) return null;

  return (
    <HomeFeaturedTabs
      locale={locale}
      currency={currency}
      heading={heading}
      tabs={tabs}
      productLabels={productLabels}
      labels={{
        tabsLabel: labels.tabsLabel,
        categoryFilterLabel: labels.categoryFilterLabel,
        allCategories: labels.allCategories,
        seeAll: labels.seeAll,
        carouselPrevious: labels.carouselPrevious,
        carouselNext: labels.carouselNext,
      }}
    />
  );
}
