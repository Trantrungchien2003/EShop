import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeBestSellers } from "../get-home-products";
import {
  HOME_BEST_SELLERS_COUNT,
  HOME_BEST_SELLERS_MIN_COUNT,
} from "../home-helpers";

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
    <section data-full-bleed className="border-b border-border bg-muted/35">
      <div className="page-width py-12 sm:py-16">
        <div className="mb-8 max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {heading}
          </h2>
          <p className="text-sm leading-relaxed text-foreground/80 sm:text-base">
            {description}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              locale={locale}
              currency={currency}
              labels={productLabels}
              headingLevel="h3"
              imageSizes={BEST_SELLERS_IMAGE_SIZES}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
