import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeBestSellers } from "../get-home-products";
import {
  HOME_BEST_SELLERS_COUNT,
  HOME_BEST_SELLERS_MIN_COUNT,
} from "../home-helpers";
import { HomeSectionHeading } from "./home-section-heading";

const BEST_SELLERS_IMAGE_SIZES =
  "(min-width: 1280px) 340px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

type HomeBestSellersProps = {
  locale: Locale;
  heading: string;
  description: string;
  productLabels: ProductCardLabels;
};

export async function HomeBestSellers({
  locale,
  heading,
  description,
  productLabels,
}: HomeBestSellersProps) {
  const [region, products] = await Promise.all([
    getRegion(),
    getHomeBestSellers(locale),
  ]);

  if (products.length < HOME_BEST_SELLERS_MIN_COUNT) {
    return null;
  }

  const currency = getCurrency(region);
  const visibleProducts = products.slice(0, HOME_BEST_SELLERS_COUNT);

  return (
    <section aria-labelledby="home-best-sellers-title" className="pt-10">
      <HomeSectionHeading
        id="home-best-sellers-title"
        title={heading}
        description={description}
      />

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {visibleProducts.map((product) => (
          <li key={product.id} className="grid">
            <ProductCard
              product={product}
              locale={locale}
              currency={currency}
              labels={productLabels}
              headingLevel="h3"
              imageSizes={BEST_SELLERS_IMAGE_SIZES}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
