import { PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import type { CatalogProduct } from "@/lib/catalog/types";
import { formatPrice, type Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export type ProductCardLabels = {
  quoteOnly: string;
  originalPrice: string;
};

type ProductCardProps = {
  product: CatalogProduct;
  locale: Locale;
  currency: Currency;
  labels: ProductCardLabels;
};

export function ProductCard({
  product,
  locale,
  currency,
  labels,
}: ProductCardProps) {
  const originalPrice =
    currency === "VND" ? product.priceVnd : product.priceUsd;
  const salePrice = product.sale
    ? currency === "VND"
      ? product.sale.priceVnd
      : product.sale.priceUsd
    : null;
  const hasSale =
    !product.isQuoteOnly &&
    product.sale !== null &&
    originalPrice !== null &&
    salePrice !== null &&
    salePrice < originalPrice;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md">
      <div className="relative aspect-square w-full overflow-hidden border-b border-border bg-white">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 280px, 50vw"
            className="object-contain p-3 transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className="flex size-full items-center justify-center bg-muted/60 text-muted-foreground"
            aria-hidden="true"
          >
            <PackageIcon className="size-10 opacity-40" />
          </div>
        )}

        {hasSale && product.sale && (
          <Badge className="absolute top-2 left-2 bg-destructive text-white">
            -{product.sale.percent}%
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-2 p-3 sm:p-4">
        <h2 className="line-clamp-3 text-sm leading-snug font-medium text-card-foreground sm:text-base">
          <Link
            href={`/${locale}/products/${product.slug}`}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h2>

        <div className="mt-auto pt-1">
          {product.isQuoteOnly || originalPrice === null ? (
            <p className="text-sm font-medium text-muted-foreground">
              {labels.quoteOnly}
            </p>
          ) : hasSale && salePrice !== null ? (
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="text-base font-semibold text-destructive">
                {formatPrice(salePrice, currency)}
              </span>
              <span className="text-xs text-muted-foreground line-through">
                <span className="sr-only">{labels.originalPrice} </span>
                {formatPrice(originalPrice, currency)}
              </span>
            </div>
          ) : (
            <p className="text-base font-semibold text-foreground">
              {formatPrice(originalPrice, currency)}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
