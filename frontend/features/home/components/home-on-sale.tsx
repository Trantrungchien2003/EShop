import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import { cn } from "cn";
import Link from "next/link";

import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import { TiltCard } from "@/components/tilt-card";
import type { CatalogProduct } from "@/lib/catalog/types";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeOnSaleProducts } from "../get-home-products";
import {
  getDisplayPrice,
  getEarliestSaleEnd,
  HOME_ON_SALE_PAGE_SIZE,
} from "../home-helpers";
import { SaleCountdown, type SaleCountdownLabels } from "./sale-countdown";

const ON_SALE_IMAGE_SIZES =
  "(min-width: 1024px) 230px, (min-width: 640px) 33vw, 50vw";

/** Up to this many sales are shown as wide cards, so a short list still fills the band. */
const WIDE_CARD_LIMIT = 2;

type HomeOnSaleProps = {
  locale: Locale;
  heading: string;
  description: string;
  seeAllLabel: string;
  viewLabel: string;
  savingsTemplate: string;
  productLabels: ProductCardLabels;
  countdownLabels: SaleCountdownLabels;
};

/** Running sales on a blue band, with the time left until the first of them ends. */
export async function HomeOnSale({
  locale,
  heading,
  description,
  seeAllLabel,
  viewLabel,
  savingsTemplate,
  productLabels,
  countdownLabels,
}: HomeOnSaleProps) {
  const region = await getRegion();
  const currency = getCurrency(region);
  const result = await getHomeOnSaleProducts(locale, currency);

  if (result.items.length === 0) return null;

  const products = result.items.slice(0, HOME_ON_SALE_PAGE_SIZE);
  const endAt = getEarliestSaleEnd(products);
  const useWideCards = products.length <= WIDE_CARD_LIMIT;

  return (
    <div className="pt-10">
      <section
        aria-labelledby="home-on-sale-title"
        className="rounded-[20px] bg-[radial-gradient(90%_140%_at_0%_0%,#339af0_0%,#1971c2_50%,#145a9c_100%)] p-4 shadow-[0_5px_0_#0b3d6b,0_26px_40px_-26px_rgb(11_37_69/0.7)] sm:p-6"
      >
        <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)] lg:items-stretch">
          <div className="flex flex-col justify-between gap-4 text-white">
            <div className="space-y-2">
              <h2
                id="home-on-sale-title"
                className="text-2xl font-extrabold tracking-[-0.015em] sm:text-3xl"
              >
                {heading}
              </h2>
              <p className="max-w-sm text-sm leading-relaxed text-white/90">
                {description}
              </p>
            </div>
            {endAt && <SaleCountdown endAt={endAt} labels={countdownLabels} />}
            <Link
              href={`/${locale}/on-sale`}
              className="inline-flex min-h-11 w-fit press-3d items-center gap-1.5 rounded-xl bg-white px-5 text-sm font-bold text-primary [--press-edge:#0b3d6b] hover:bg-[#f5faff] focus-visible:ring-3 focus-visible:ring-white/70 focus-visible:outline-none"
            >
              {seeAllLabel}
              <ArrowRightIcon className="size-4" aria-hidden="true" />
            </Link>
          </div>

          {useWideCards ? (
            <ul
              className={
                products.length === 1
                  ? "grid"
                  : "grid gap-3 sm:gap-4 lg:grid-cols-2"
              }
            >
              {products.map((product) => (
                <li key={product.id} className="grid">
                  <WideDealCard
                    product={product}
                    locale={locale}
                    currency={currency}
                    viewLabel={viewLabel}
                    savingsTemplate={savingsTemplate}
                    single={products.length === 1}
                    labels={productLabels}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {products.map((product) => (
                <li key={product.id} className="grid">
                  <ProductCard
                    product={product}
                    locale={locale}
                    currency={currency}
                    labels={productLabels}
                    headingLevel="h3"
                    imageSizes={ON_SALE_IMAGE_SIZES}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

/**
 * A sale shown wide: the machine on the left, the prices large on the right.
 * A single sale also gets a stub with the percentage and the amount saved.
 */
function WideDealCard({
  product,
  locale,
  currency,
  viewLabel,
  savingsTemplate,
  single,
  labels,
}: {
  product: CatalogProduct;
  locale: Locale;
  currency: Currency;
  viewLabel: string;
  savingsTemplate: string;
  single: boolean;
  labels: ProductCardLabels;
}) {
  const price = getDisplayPrice(product, currency);
  const showStub = single && price.kind === "sale";

  return (
    <TiltCard className="h-full rounded-[14px]" maxTilt={4}>
      <article
        className={cn(
          "group relative grid h-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center",
          showStub
            ? "sm:grid-cols-[180px_minmax(0,1fr)_auto] lg:grid-cols-[220px_minmax(0,1fr)_auto]"
            : "sm:grid-cols-[180px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)]",
          "gap-4 overflow-hidden tile-3d p-3 focus-within:ring-2 focus-within:ring-white focus-within:ring-offset-2 focus-within:ring-offset-primary sm:gap-6 sm:p-5",
        )}
      >
        <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-linear-to-b from-white to-[#dcedfd]">
          {product.imageUrl && (
            <div data-depth className="absolute inset-0 [--depth:44]">
              <Image
                src={product.imageUrl}
                alt=""
                fill
                sizes="(min-width: 1024px) 300px, 40vw"
                className="object-contain p-3"
              />
            </div>
          )}
          {price.kind === "sale" && (
            <span className="absolute top-2.5 left-2.5 rounded-full bg-(--sale) px-2.5 py-0.5 text-sm font-bold price text-white shadow-[0_2px_0_#8f1d1d]">
              -{price.percent}%
            </span>
          )}
        </div>

        <div className="min-w-0 space-y-3">
          <h3 className="text-base leading-snug font-bold text-card-foreground sm:text-xl">
            <Link
              href={`/${locale}/products/${product.slug}`}
              className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none"
            >
              {product.name}
            </Link>
          </h3>
          {price.kind === "sale" ? (
            <div className="space-y-0.5">
              <p className="text-2xl leading-none font-extrabold price text-(--sale) sm:text-3xl">
                {formatPrice(price.price, currency)}
              </p>
              <p className="text-sm price text-muted-foreground line-through">
                <span className="sr-only">{labels.originalPrice} </span>
                {formatPrice(price.original, currency)}
              </p>
            </div>
          ) : price.kind === "regular" ? (
            <p className="text-2xl font-extrabold price text-foreground">
              {formatPrice(price.price, currency)}
            </p>
          ) : (
            <p className="text-sm font-semibold text-primary">
              {labels.quoteOnly}
            </p>
          )}
          <span
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white shadow-[0_4px_0_var(--sky-deep)] transition-transform group-active:translate-y-[3px] motion-reduce:transition-none"
            aria-hidden="true"
          >
            {viewLabel}
            <ArrowRightIcon className="size-4" />
          </span>
        </div>

        {showStub && price.kind === "sale" && (
          <div className="hidden flex-col items-center justify-center gap-1 self-stretch border-l-2 border-dashed border-border pr-2 pl-6 text-center sm:flex lg:pr-6 lg:pl-10">
            <p className="text-5xl leading-none font-extrabold price text-(--sale) lg:text-6xl">
              -{price.percent}%
            </p>
            <p className="text-sm font-semibold price text-muted-foreground">
              {formatTemplate(savingsTemplate, {
                amount: formatPrice(price.original - price.price, currency),
              })}
            </p>
          </div>
        )}
      </article>
    </TiltCard>
  );
}
