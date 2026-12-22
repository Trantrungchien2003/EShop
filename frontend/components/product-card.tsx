import { PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import {
  CompareButton,
  type CompareButtonLabels,
} from "@/components/compare-button";
import { TiltCard } from "@/components/tilt-card";
import {
  WishlistButton,
  type WishlistButtonLabels,
} from "@/components/wishlist-button";
import {
  getDisplayPrice,
  getProductStatusKind,
} from "@/lib/catalog/display-price";
import type { CatalogProduct } from "@/lib/catalog/types";
import { formatPrice, type Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export type ProductCardLabels = CompareButtonLabels &
  WishlistButtonLabels & {
    quoteOnly: string;
    originalPrice: string;
    outOfStock?: string;
  };

const DEFAULT_IMAGE_SIZES =
  "(min-width: 1280px) 270px, (min-width: 1024px) 25vw, 50vw";

type ProductCardProps = {
  product: CatalogProduct;
  locale: Locale;
  currency: Currency;
  labels: ProductCardLabels;
  headingLevel?: "h2" | "h3";
  imageSizes?: string;
};

export function ProductCard({
  product,
  locale,
  currency,
  labels,
  headingLevel = "h2",
  imageSizes = DEFAULT_IMAGE_SIZES,
}: ProductCardProps) {
  const Heading = headingLevel;
  const price = getDisplayPrice(product, currency);
  const status = getProductStatusKind(product, currency);

  return (
    <TiltCard className="h-full rounded-[14px]">
      <article className="group relative flex h-full flex-col overflow-hidden tile-3d has-[a[data-card-link]:focus-visible]:ring-2 has-[a[data-card-link]:focus-visible]:ring-ring has-[a[data-card-link]:focus-visible]:ring-offset-2 has-[a[data-card-link]:focus-visible]:ring-offset-background">
        <div className="relative aspect-square w-full overflow-hidden bg-linear-to-b from-white via-white to-[#e7f2fe]">
          {product.imageUrl ? (
            <div data-depth className="absolute inset-0 [--depth:36]">
              <Image
                src={product.imageUrl}
                alt=""
                fill
                sizes={imageSizes}
                className="object-contain p-4"
              />
            </div>
          ) : (
            <div
              className="flex size-full items-center justify-center text-muted-foreground"
              aria-hidden="true"
            >
              <PackageIcon className="size-10 opacity-40" />
            </div>
          )}

          {price.kind === "sale" && (
            <span className="absolute top-2.5 left-2.5 z-10 rounded-full bg-(--sale) px-2 py-0.5 text-xs font-bold price text-white shadow-[0_2px_0_#8f1d1d]">
              -{price.percent}%
            </span>
          )}

          {status === "outOfStock" && labels.outOfStock ? (
            <span className="absolute top-2.5 right-2.5 z-10 max-w-[65%] truncate rounded-full bg-[#0b2545]/85 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {labels.outOfStock}
            </span>
          ) : status === "quoteOnly" ? (
            <span
              aria-hidden="true"
              className="absolute top-2.5 right-2.5 z-10 max-w-[68%] truncate rounded-full border border-primary/40 bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-primary"
            >
              {labels.quoteOnly}
            </span>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col gap-2 border-t border-border p-3 sm:p-4">
          <Heading className="line-clamp-2 min-h-[2.6em] text-sm leading-snug font-medium text-card-foreground sm:text-[15px]">
            <Link
              href={`/${locale}/products/${product.slug}`}
              data-card-link=""
              className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none"
            >
              {product.name}
            </Link>
          </Heading>

          <div className="mt-auto">
            {price.kind === "quote" ? (
              <p className="inline-flex rounded-full border border-dashed border-primary/60 px-2.5 py-0.5 text-sm font-semibold text-primary">
                {labels.quoteOnly}
              </p>
            ) : price.kind === "sale" ? (
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-lg font-bold price text-(--sale)">
                  {formatPrice(price.price, currency)}
                </span>
                <span className="text-xs price text-muted-foreground line-through">
                  <span className="sr-only">{labels.originalPrice} </span>
                  {formatPrice(price.original, currency)}
                </span>
              </div>
            ) : (
              <p className="text-lg font-bold price text-foreground">
                {formatPrice(price.price, currency)}
              </p>
            )}
          </div>
        </div>

        <div className="relative z-20 flex items-center justify-between gap-1 border-t border-border/80 bg-card px-1.5 py-1 sm:px-2.5 sm:py-1.5">
          <CompareButton
            productId={product.id}
            productName={product.name}
            labels={labels}
            variant="card"
          />
          <WishlistButton
            productId={product.id}
            productName={product.name}
            locale={locale}
            labels={labels}
            variant="card"
          />
        </div>
      </article>
    </TiltCard>
  );
}
