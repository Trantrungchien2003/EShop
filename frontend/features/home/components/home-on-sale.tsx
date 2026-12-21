import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeOnSaleProducts } from "../get-home-products";
import { HOME_ON_SALE_PAGE_SIZE } from "../home-helpers";

const ON_SALE_IMAGE_SIZES =
  "(min-width: 1280px) 260px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

type HomeOnSaleProps = {
  locale: Locale;
  heading: string;
  description: string;
  seeAllLabel: string;
  productLabels: ProductCardLabels;
};

export async function HomeOnSale({
  locale,
  heading,
  description,
  seeAllLabel,
  productLabels,
}: HomeOnSaleProps) {
  const region = await getRegion();
  const currency = getCurrency(region);
  const result = await getHomeOnSaleProducts(locale, currency);

  if (result.items.length === 0) return null;

  const products = result.items.slice(0, HOME_ON_SALE_PAGE_SIZE);

  return (
    <section
      data-full-bleed
      className="border-y border-red-200/70 bg-red-50/70"
    >
      <div className="page-width py-12 sm:py-16">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8 xl:grid-cols-[280px_1fr]">
          <div className="flex flex-col items-start gap-4">
            <h2 className="text-2xl font-bold tracking-tight text-red-700 sm:text-3xl">
              {heading}
            </h2>
            <p className="text-sm leading-relaxed text-foreground/80 sm:text-base">
              {description}
            </p>
            <Link
              href={`/${locale}/on-sale`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-red-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none"
            >
              <span>{seeAllLabel}</span>
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                locale={locale}
                currency={currency}
                labels={productLabels}
                headingLevel="h3"
                imageSizes={ON_SALE_IMAGE_SIZES}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
