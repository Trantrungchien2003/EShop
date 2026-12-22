import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import type { ProductCardLabels } from "@/components/product-card";
import { ProductRowGrid } from "@/components/product-row";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeCategoryProducts } from "../get-home-products";
import { CategoryTabs } from "./category-tabs";
import { HomeSectionHeading, SEE_ALL_LINK_CLASS } from "./home-section-heading";

type HomeCategoryRowsProps = {
  locale: Locale;
  heading: string;
  seeAllCategoryTemplate: string;
  productLabels: ProductCardLabels;
};

/** Each category's first products behind a tab. */
export async function HomeCategoryRows({
  locale,
  heading,
  seeAllCategoryTemplate,
  productLabels,
}: HomeCategoryRowsProps) {
  const [categories, region] = await Promise.all([
    getMenuCategories(),
    getRegion(),
  ]);

  if (categories.length === 0) return null;

  const currency = getCurrency(region);
  const pages = await Promise.all(
    categories.map((category) =>
      getHomeCategoryProducts(locale, category.id, currency),
    ),
  );

  const tabs = categories
    .map((category, index) => ({
      category,
      items: pages[index]?.items ?? [],
    }))
    .filter((row) => row.items.length > 0)
    .map(({ category, items }) => {
      const categoryName = category[locale].name;
      return {
        id: category.id,
        name: categoryName,
        panel: (
          <div className="space-y-4">
            <ProductRowGrid
              products={items}
              locale={locale}
              currency={currency}
              labels={productLabels}
              headingLevel="h3"
            />
            <div className="flex justify-center">
              <Link
                href={`/${locale}/categories/${category[locale].slug}`}
                className={SEE_ALL_LINK_CLASS}
              >
                <span>
                  {seeAllCategoryTemplate.replace("{name}", () => categoryName)}
                </span>
                <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ),
      };
    });

  if (tabs.length === 0) return null;

  return (
    <section aria-labelledby="home-category-tabs-title" className="pt-10">
      <HomeSectionHeading id="home-category-tabs-title" title={heading} />
      <CategoryTabs label={heading} tabs={tabs} />
    </section>
  );
}
