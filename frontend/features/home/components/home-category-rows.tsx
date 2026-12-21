import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeCategoryProducts } from "../get-home-products";
import {
  getCategoryRowItemVisibility,
  HOME_CATEGORY_PAGE_SIZE,
} from "../home-helpers";

const CATEGORY_ROW_IMAGE_SIZES =
  "(min-width: 1280px) 270px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

type HomeCategoryRowsProps = {
  locale: Locale;
  seeAllLabel: string;
  seeAllCategoryTemplate: string;
  productLabels: ProductCardLabels;
};

export async function HomeCategoryRows({
  locale,
  seeAllLabel,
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

  const nonEmptyRows = categories
    .map((category, index) => ({
      category,
      items: pages[index]?.items ?? [],
    }))
    .filter((row) => row.items.length > 0);

  if (nonEmptyRows.length === 0) return null;

  return (
    <div className="space-y-12 py-10 sm:space-y-14 sm:py-12">
      {nonEmptyRows.map(({ category, items }) => {
        const categoryName = category[locale].name;
        const visibleProducts = items.slice(0, HOME_CATEGORY_PAGE_SIZE);

        return (
          <section key={category.id} className="space-y-5">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                {categoryName}
              </h2>
              <Link
                href={`/${locale}/categories/${category[locale].slug}`}
                aria-label={seeAllCategoryTemplate.replace(
                  "{name}",
                  () => categoryName,
                )}
                className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-md px-1 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
              >
                <span>{seeAllLabel}</span>
                <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {visibleProducts.map((product, index) => (
                <div
                  key={product.id}
                  className={getCategoryRowItemVisibility(index)}
                >
                  <ProductCard
                    product={product}
                    locale={locale}
                    currency={currency}
                    labels={productLabels}
                    headingLevel="h3"
                    imageSizes={CATEGORY_ROW_IMAGE_SIZES}
                  />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
