import type { ProductCardLabels } from "@/components/product-card";
import { getCategoryRows } from "@/lib/catalog/get-catalog-data";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import {
  buildFeaturedCategoryCards,
  buildFeaturedTabs,
} from "../featured-tabs";
import {
  getHomeBestSellers,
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
    onSalePromo: string;
    bestSellersPromo: string;
    newArrivalsPromo: string;
    exploreCategoryBadge: string;
    exploreCategoryAction: string;
    countSingular: string;
    countPlural: string;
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

  const [rows, onSalePage, bestSellers, newestPage] = await Promise.all([
    getCategoryRows(locale, currency),
    getHomeOnSaleProducts(locale, currency),
    getHomeBestSellers(locale),
    getHomeNewestProducts(locale, currency),
  ]);

  const tabs = buildFeaturedTabs({
    locale,
    onSaleProducts: onSalePage.items,
    bestSellers,
    newestProducts: newestPage.items,
    categories: rows.map(({ category, page }) => ({
      id: category.id,
      name: category[locale].name,
      slug: category[locale].slug,
      products: page.items,
    })),
    labels: {
      onSale: labels.onSaleTab,
      bestSellers: labels.bestSellersTab,
      newest: labels.newArrivalsTab,
      onSalePromo: labels.onSalePromo,
      bestSellersPromo: labels.bestSellersPromo,
      newestPromo: labels.newArrivalsPromo,
    },
  });

  if (tabs.length === 0) return null;

  const categoryCards = buildFeaturedCategoryCards({
    locale,
    categories: rows.map(({ category, page }) => ({
      id: category.id,
      name: category[locale].name,
      slug: category[locale].slug,
      viSlug: category.vi.slug,
      enSlug: category.en.slug,
      totalCount: page.totalCount,
      newestImageUrl: page.items[0]?.imageUrl ?? null,
    })),
    countSingular: labels.countSingular,
    countPlural: labels.countPlural,
  });

  return (
    <HomeFeaturedTabs
      locale={locale}
      currency={currency}
      heading={heading}
      tabs={tabs}
      categoryCards={categoryCards}
      productLabels={productLabels}
      labels={{
        tabsLabel: labels.tabsLabel,
        categoryFilterLabel: labels.categoryFilterLabel,
        allCategories: labels.allCategories,
        seeAll: labels.seeAll,
        exploreCategoryBadge: labels.exploreCategoryBadge,
        exploreCategoryAction: labels.exploreCategoryAction,
        countSingular: labels.countSingular,
        countPlural: labels.countPlural,
        carouselPrevious: labels.carouselPrevious,
        carouselNext: labels.carouselNext,
      }}
    />
  );
}
