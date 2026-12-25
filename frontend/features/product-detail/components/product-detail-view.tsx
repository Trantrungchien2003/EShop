import { Suspense } from "react";
import {
  BookOpenIcon,
  CircleCheckIcon,
  CircleXIcon,
  DownloadIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CompareButton } from "@/components/compare-button";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { WishlistButton } from "@/components/wishlist-button";
import { formatFileSize } from "@/lib/format-file-size";
import { tiersForCurrency } from "@/lib/catalog/price-tiers";
import { formatPrice, type Currency } from "@/lib/format-price";
import { getGuideSlugForCategory } from "@/lib/guides/guide-slugs";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "cn";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

import {
  formatTemplate,
  getVisibleSpecEntries,
  parseCompatibilityLines,
} from "../product-detail-helpers";
import type { ProductDetail } from "../types";
import { AddToCartControls } from "./add-to-cart-controls";
import {
  ProductAccessories,
  ProductAccessoriesSkeleton,
} from "./product-accessories";
import { ProductGallery } from "./product-gallery";
import { ResellerPrice } from "./reseller-price";
import { ProductVideo } from "./product-video";
import { RelatedProducts, RelatedProductsSkeleton } from "./related-products";

import { QuestionForm, MoreQuestions } from "./question-controls";
import { QuestionItem } from "./question-item";
import type { ReviewPage, QuestionPage } from "../types";
import { ReviewForm, MoreReviews } from "./review-controls";
import { ReviewItem, Stars } from "./review-item";

type ProductDetailViewProps = {
  reviews: ReviewPage;
  questions: QuestionPage;
  product: ProductDetail;
  locale: Locale;
  currency: Currency;
  dictionary: Dictionary;
};

export function ProductDetailView({
  reviews,
  questions,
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
  const guideSlug = product.category
    ? getGuideSlugForCategory([
        product.category.vi.slug,
        product.category.en.slug,
      ])
    : null;
  const description = text.description.trim();
  const specRows = getVisibleSpecEntries(product.specs, specLabels, specValues);
  const compatibilityItems = parseCompatibilityLines(text.compatibility);
  const hasSpecs = specRows.length > 0;
  const hasCompatibility = compatibilityItems.length > 0;

  const originalPrice =
    currency === "VND" ? product.priceVnd : product.priceUsd;
  const salePrice = product.sale
    ? currency === "VND"
      ? product.sale.priceVnd
      : product.sale.priceUsd
    : null;
  const isQuoteOnly = product.isQuoteOnly || originalPrice === null;
  const tiers = tiersForCurrency(product.priceTiers, currency);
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
              <span className="inline-flex items-center gap-2">
                {detail.brand}:{" "}
                {product.brandLogoUrl && (
                  <span className="relative inline-block h-6 w-16 overflow-hidden dark:rounded dark:bg-image-well">
                    <Image
                      src={product.brandLogoUrl}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-contain object-left dark:object-center dark:p-0.5"
                    />
                  </span>
                )}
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

          <div className="space-y-2 rounded-xl border border-border bg-card p-4">
            {isQuoteOnly ? (
              <>
                <p className="text-xl font-semibold text-primary-text">
                  {detail.quoteOnlyPrice}
                </p>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {detail.quoteOnlyNote}
                </p>
              </>
            ) : hasSale && product.sale && salePrice !== null ? (
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-3xl font-bold price text-sale-text">
                    {formatPrice(salePrice, currency)}
                  </span>
                  <span className="text-base price text-muted-foreground line-through">
                    <span className="sr-only">
                      {productLabels.originalPrice}{" "}
                    </span>
                    {formatPrice(originalPrice, currency)}
                  </span>
                  <Badge className="bg-(--sale) text-white">
                    -{product.sale.percent}%
                  </Badge>
                </div>
                <p className="text-sm font-medium text-sale-text">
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
              <p className="text-3xl font-bold price text-primary-text">
                {formatPrice(originalPrice, currency)}
              </p>
            )}
            {!isQuoteOnly && (
              <ResellerPrice
                key={product.id + currency}
                productId={product.id}
                currency={currency}
                label={detail.resellerPrice}
              />
            )}
            {!isQuoteOnly && tiers.length > 0 && (
              <ul className="space-y-1 text-sm text-muted-foreground">
                {tiers.map((tier) => (
                  <li key={tier.minQuantity}>
                    {formatTemplate(detail.tierPrice, {
                      n: tier.minQuantity,
                      price: formatPrice(tier.price, currency),
                    })}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {product.inStock ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-300">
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

          <div className="space-y-3 pt-1">
            {isQuoteOnly ? (
              <Link
                href={`/${locale}/quote-request?product=${product.id}`}
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "min-h-11 w-full px-6 text-base font-semibold sm:w-auto",
                )}
              >
                {detail.requestQuote}
              </Link>
            ) : product.inStock ? (
              <AddToCartControls
                key={product.id}
                productId={product.id}
                locale={locale}
                labels={{
                  quantity: detail.quantity,
                  decreaseQuantity: detail.decreaseQuantity,
                  increaseQuantity: detail.increaseQuantity,
                  addToCart: detail.addToCart,
                  addedToCart: detail.addedToCart,
                  viewCart: detail.viewCart,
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

            <div className="flex flex-wrap items-start gap-2.5">
              <WishlistButton
                productId={product.id}
                productName={text.name}
                locale={locale}
                returnUrl={`/${locale}/products/${text.slug}`}
                variant="detail"
                labels={productLabels}
              />
              <CompareButton
                productId={product.id}
                productName={text.name}
                variant="detail"
                labels={productLabels}
              />
            </div>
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

      {(hasSpecs || hasCompatibility) && (
        <div
          className={cn(
            "grid gap-8 border-t border-border pt-8",
            hasSpecs && hasCompatibility && "lg:grid-cols-2 lg:items-start",
          )}
        >
          {hasSpecs && (
            <section className="min-w-0 space-y-4">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                {detail.specsHeading}
              </h2>
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <table className="w-full table-fixed border-collapse text-sm sm:table-auto">
                  <tbody>
                    {specRows.map((row) => (
                      <tr
                        key={row.key}
                        className="border-b border-border last:border-b-0 odd:bg-muted/35"
                      >
                        <th
                          scope="row"
                          className={cn(
                            "w-2/5 px-3 py-3 text-left align-top font-medium break-words text-muted-foreground sm:px-4",
                            !hasCompatibility && "sm:w-64",
                          )}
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

          {hasCompatibility && (
            <section className="min-w-0 space-y-4">
              <h2 className="text-xl font-bold tracking-tight text-foreground">
                {detail.compatibilityHeading}
              </h2>
              <ul className="space-y-2 rounded-xl border border-border bg-card p-4 text-sm leading-relaxed text-foreground sm:p-5 sm:text-base">
                {compatibilityItems.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 break-words"
                  >
                    <span
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
                      aria-hidden="true"
                    />
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {product.youTubeVideoId && (
        <ProductVideo
          key={product.id}
          videoId={product.youTubeVideoId}
          posterUrl={product.imageUrls[0] ?? null}
          productName={text.name}
          labels={{
            heading: detail.videoHeading,
            playVideo: detail.playVideo,
            videoNote: detail.videoNote,
            videoTitle: detail.videoTitle,
          }}
        />
      )}

      {product.downloads.length > 0 && (
        <section className="space-y-4 border-t border-border pt-8">
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {detail.driversHeading}
          </h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {product.downloads.map((download) => (
              <li
                key={download.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="font-medium break-words text-foreground">
                    {download.title}
                  </p>
                  <p className="text-sm break-all text-muted-foreground sm:break-words">
                    {download.fileName} ·{" "}
                    {formatFileSize(download.sizeBytes, locale)}
                  </p>
                </div>
                <a
                  href={download.url}
                  download
                  aria-label={formatTemplate(detail.downloadLabel, {
                    title: download.title,
                  })}
                  className={cn(
                    buttonVariants({ variant: "outline" }),
                    "h-auto min-h-10 shrink-0 px-3.5 py-2",
                  )}
                >
                  <DownloadIcon className="size-4" aria-hidden="true" />
                  <span>{detail.download}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {guideSlug && (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <BookOpenIcon
              aria-hidden="true"
              className="mt-0.5 size-6 shrink-0"
            />
            <div className="space-y-1">
              <h2 className="text-lg font-bold tracking-tight">
                {detail.guideHeading}
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {detail.guideDescription}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-start gap-x-5 sm:flex-row sm:items-center">
            <Link
              href={`/${locale}/guides/${guideSlug}`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 px-4",
              )}
            >
              {detail.viewGuide}
            </Link>
            <Link
              href={`/${locale}/guides/ultraviewer`}
              className="inline-flex min-h-11 items-center rounded text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {detail.remoteGuide}
            </Link>
          </div>
        </section>
      )}

      <section id="reviews" className="space-y-4 border-t border-border pt-8">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {dictionary.reviews.title}
        </h2>
        {product.reviewSummary.average === null ? (
          <p>{dictionary.reviews.empty}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <strong className="text-2xl">
              {product.reviewSummary.average.toFixed(1)}
            </strong>
            <Stars
              rating={product.reviewSummary.average}
              labels={dictionary.reviews}
            />
            <span>
              {dictionary.reviews.count.replace(
                "{count}",
                String(product.reviewSummary.count),
              )}
            </span>
          </div>
        )}
        <ReviewForm
          key={product.id}
          productId={product.id}
          labels={dictionary.reviews}
          locale={locale}
          slug={text.slug}
        />
        {reviews.items.map((item) => (
          <ReviewItem
            key={item.id}
            item={item}
            labels={dictionary.reviews}
            locale={locale}
          />
        ))}
        {reviews.totalCount > reviews.pageSize && (
          <MoreReviews
            key={product.id + "-" + reviews.items[0]?.id}
            productId={product.id}
            firstIds={reviews.items.map((r) => r.id)}
            labels={dictionary.reviews}
            locale={locale}
          />
        )}
      </section>
      <section id="questions" className="space-y-4 border-t border-border pt-8">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {dictionary.questions.title}
        </h2>
        {!questions.items.length && <p>{dictionary.questions.empty}</p>}
        <QuestionForm
          key={product.id}
          productId={product.id}
          labels={dictionary.questions}
          locale={locale}
        />
        {questions.items.map((item) => (
          <QuestionItem
            key={item.id}
            item={item}
            labels={dictionary.questions}
            locale={locale}
          />
        ))}
        {questions.totalCount > questions.pageSize && (
          <MoreQuestions
            key={product.id + "-" + questions.items[0]?.id}
            productId={product.id}
            firstIds={questions.items.map((r) => r.id)}
            labels={dictionary.questions}
            locale={locale}
          />
        )}
      </section>

      <Suspense
        key={`accessories:${product.id}:${currency}`}
        fallback={
          <ProductAccessoriesSkeleton heading={detail.accessoriesHeading} />
        }
      >
        <ProductAccessories
          productId={product.id}
          locale={locale}
          currency={currency}
          heading={detail.accessoriesHeading}
          productLabels={productLabels}
        />
      </Suspense>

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
