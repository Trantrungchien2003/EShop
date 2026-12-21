import { Suspense } from "react";
import { CircleCheckIcon, CircleXIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatPrice, type Currency } from "@/lib/format-price";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

import {
  formatTemplate,
  getVisibleSpecEntries,
} from "../product-detail-helpers";
import type { ProductDetail } from "../types";
import { AddToCartControls } from "./add-to-cart-controls";
import { ProductGallery } from "./product-gallery";
import { RelatedProducts, RelatedProductsSkeleton } from "./related-products";

type ProductDetailViewProps = {
  product: ProductDetail;
  locale: Locale;
  currency: Currency;
  dictionary: Dictionary;
};

export function ProductDetailView({
  product,
  locale,
  currency,
  dictionary,
}: ProductDetailViewProps) {
  const {
    catalog,
    product: productLabels,
    productDetail: detail,
    specs: specLabels,
    specValues,
  } = dictionary;

  const text = product[locale];
  const description = text.description.trim();
  const specRows = getVisibleSpecEntries(product.specs, specLabels, specValues);

  const originalPrice =
    currency === "VND" ? product.priceVnd : product.priceUsd;
  const salePrice = product.sale
    ? currency === "VND"
      ? product.sale.priceVnd
      : product.sale.priceUsd
    : null;
  const isQuoteOnly = product.isQuoteOnly || originalPrice === null;
  const hasSale =
    !isQuoteOnly &&
    product.sale !== null &&
    salePrice !== null &&
    salePrice < originalPrice;

  return (
    <div className="space-y-10">
      <nav aria-label={catalog.breadcrumb}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {catalog.home}
            </Link>
          </li>
          {product.category && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link
                  href={`/${locale}/categories/${product.category[locale].slug}`}
                  className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                >
                  {product.category[locale].name}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li
            aria-current="page"
            className="min-w-0 font-medium break-words text-foreground"
          >
            {text.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-12">
        <ProductGallery
          key={product.id}
          images={product.imageUrls}
          productName={text.name}
          labels={{
            galleryLabel: detail.galleryLabel,
            imageCounter: detail.imageCounter,
            previousImage: detail.previousImage,
            nextImage: detail.nextImage,
          }}
        />

        <div className="min-w-0 space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight break-words text-foreground sm:text-3xl">
              {text.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>
                {detail.brand}:{" "}
                <span className="font-medium text-foreground">
                  {product.brand}
                </span>
              </span>
              <span className="break-all sm:break-words">
                {detail.sku}:{" "}
                <span className="font-mono font-medium text-foreground">
                  {product.sku}
                </span>
              </span>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-muted/35 p-4">
            {isQuoteOnly ? (
              <>
                <p className="text-xl font-semibold text-foreground">
                  {detail.quoteOnlyPrice}
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {detail.quoteOnlyNote}
                </p>
              </>
            ) : hasSale && product.sale && salePrice !== null ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-3xl font-bold text-destructive">
                    {formatPrice(salePrice, currency)}
                  </span>
                  <span className="text-base text-muted-foreground line-through">
                    <span className="sr-only">
                      {productLabels.originalPrice}{" "}
                    </span>
                    {formatPrice(originalPrice, currency)}
                  </span>
                  <Badge className="bg-destructive text-white">
                    -{product.sale.percent}%
                  </Badge>
                </div>
                <p className="text-sm font-medium text-destructive">
                  {formatTemplate(detail.savings, {
                    amount: formatPrice(originalPrice - salePrice, currency),
                  })}
                </p>
                <p className="text-sm text-muted-foreground">
                  {formatTemplate(detail.saleEnds, {
                    time: formatVietnamTimeForLocale(
                      product.sale.endAt,
                      locale,
                    ),
                  })}
                </p>
              </div>
            ) : (
              <p className="text-3xl font-bold text-foreground">
                {formatPrice(originalPrice, currency)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {product.inStock ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <CircleCheckIcon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{detail.inStock}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-medium text-destructive">
                <CircleXIcon className="size-4 shrink-0" aria-hidden="true" />
                <span>{detail.outOfStock}</span>
              </span>
            )}

            {product.warrantyMonths > 0 && (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <ShieldCheckIcon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {formatTemplate(detail.warranty, {
                    months: product.warrantyMonths,
                  })}
                </span>
              </span>
            )}
          </div>

          <div className="pt-1">
            {isQuoteOnly ? (
              <Button
                size="lg"
                className="min-h-11 w-full px-6 text-base font-semibold sm:w-auto"
                nativeButton={false}
                render={
                  <Link
                    href={`/${locale}/quote-request?product=${product.id}`}
                  />
                }
              >
                {detail.requestQuote}
              </Button>
            ) : product.inStock ? (
              <AddToCartControls
                key={product.id}
                productId={product.id}
                labels={{
                  quantity: detail.quantity,
                  decreaseQuantity: detail.decreaseQuantity,
                  increaseQuantity: detail.increaseQuantity,
                  addToCart: detail.addToCart,
                  addedToCart: detail.addedToCart,
                  cartStorageError: detail.cartStorageError,
                  cartFullError: detail.cartFullError,
                }}
              />
            ) : (
              <Button
                size="lg"
                disabled
                className="min-h-11 w-full px-6 text-base font-semibold sm:w-auto"
              >
                {detail.outOfStock}
              </Button>
            )}
          </div>

          {description.length > 0 && (
            <section className="space-y-3 border-t border-border pt-6">
              <h2 className="text-lg font-bold tracking-tight text-foreground">
                {detail.descriptionHeading}
              </h2>
              <p className="text-sm leading-relaxed break-words whitespace-pre-line text-foreground/90 sm:text-base">
                {text.description}
              </p>
            </section>
          )}
        </div>
      </div>

      {specRows.length > 0 && (
        <section className="space-y-4 border-t border-border pt-8">
          <h2 className="text-xl font-bold tracking-tight text-foreground">
            {detail.specsHeading}
          </h2>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full table-fixed border-collapse text-sm sm:table-auto">
              <tbody>
                {specRows.map((row) => (
                  <tr
                    key={row.key}
                    className="border-b border-border last:border-b-0 odd:bg-muted/35"
                  >
                    <th
                      scope="row"
                      className="w-2/5 px-3 py-3 text-left align-top font-medium break-words text-muted-foreground sm:w-64 sm:px-4"
                    >
                      {row.label}
                    </th>
                    <td className="px-3 py-3 align-top break-words text-foreground sm:px-4">
                      {row.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {product.category && (
        <Suspense
          key={`${product.id}:${currency}`}
          fallback={<RelatedProductsSkeleton heading={detail.moreInCategory} />}
        >
          <RelatedProducts
            categoryId={product.category.id}
            excludeProductId={product.id}
            locale={locale}
            currency={currency}
            heading={detail.moreInCategory}
            productLabels={productLabels}
          />
        </Suspense>
      )}
    </div>
  );
}
