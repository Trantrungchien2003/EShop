"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangleIcon, CheckIcon, PackageIcon, XIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { QuantityStepper } from "@/components/quantity-stepper";
import { QuotePdfDownload } from "@/components/quote-pdf-download";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  addManyToCart,
  MIN_CART_QUANTITY,
  type CartItem,
} from "@/lib/cart/cart-storage";
import { fetchCartSummary, type CartSummary } from "@/lib/cart/cart-summary";
import type { CatalogProduct } from "@/lib/catalog/types";
import {
  formatPrice,
  fromApiCurrency,
  type Currency,
} from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

import {
  BUNDLE_ITEMS_PARAM,
  readBundleItems,
  removeBundleItem,
  setBundleQuantity,
  writeBundleItems,
} from "../bundle-items";
import type { BundleCategory, BundleLabels, QuotePdfLabels } from "../types";

const SUMMARY_DEBOUNCE_MS = 250;

type BundleBuilderProps = {
  locale: Locale;
  currency: Currency;
  categories: BundleCategory[];
  labels: BundleLabels;
  quotePdfLabels: QuotePdfLabels;
};

type FetchState = {
  summary: CartSummary | null;
  summaryKey: string | null;
  errorKey: string | null;
  settledRequestId: number;
};

type CartFeedback =
  | { kind: "added"; message: string }
  | { kind: "empty"; message: string }
  | { kind: "error"; message: string };

const EMPTY_FETCH_STATE: FetchState = {
  summary: null,
  summaryKey: null,
  errorKey: null,
  settledRequestId: 0,
};

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function updateUrlItems(nextItems: readonly CartItem[]): void {
  const nextParams = new URLSearchParams(window.location.search);
  const serialized = writeBundleItems(nextItems);
  if (serialized) {
    nextParams.set(BUNDLE_ITEMS_PARAM, serialized);
  } else {
    nextParams.delete(BUNDLE_ITEMS_PARAM);
  }
  const query = nextParams.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);
}

export function BundleBuilder({
  locale,
  currency,
  categories,
  labels,
  quotePdfLabels,
}: BundleBuilderProps) {
  const searchParams = useSearchParams();
  const itemsParam = searchParams.get(BUNDLE_ITEMS_PARAM);
  const items = useMemo(() => readBundleItems(itemsParam), [itemsParam]);

  const [refreshNonce, setRefreshNonce] = useState(0);
  const [pendingRequestId, setPendingRequestId] = useState(0);
  const [fetchState, setFetchState] = useState<FetchState>(EMPTY_FETCH_STATE);
  const [cartFeedback, setCartFeedback] = useState<CartFeedback | null>(null);

  const requestIdRef = useRef(0);
  const summaryRef = useRef<HTMLElement>(null);
  // On phones the summary comes after every category, far down the page.
  const [isSummaryBelow, setIsSummaryBelow] = useState(false);

  useEffect(() => {
    const summaryElement = summaryRef.current;
    if (!summaryElement) return;

    const observer = new IntersectionObserver(([entry]) => {
      setIsSummaryBelow(
        !entry.isIntersecting && entry.boundingClientRect.top > 0,
      );
    });
    observer.observe(summaryElement);
    return () => observer.disconnect();
  }, []);

  const quantityById = useMemo(
    () => new Map(items.map((item) => [item.productId, item.quantity])),
    [items],
  );

  const productById = useMemo(() => {
    const map = new Map<number, CatalogProduct>();
    for (const category of categories) {
      for (const product of category.products) {
        map.set(product.id, product);
      }
    }
    return map;
  }, [categories]);

  const itemsKey = writeBundleItems(items);
  const requestKey = `${locale}:${currency}:${itemsKey}#${refreshNonce}`;
  const isEmpty = items.length === 0;

  // Refresh prices when returning to the tab or restoring the page from bfcache.
  useEffect(() => {
    const triggerRefresh = () => {
      setRefreshNonce((nonce) => nonce + 1);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        triggerRefresh();
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        triggerRefresh();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // Debounced server-side pricing for the chosen set; cancels in-flight fetches on change.
  useEffect(() => {
    if (items.length === 0) {
      requestIdRef.current += 1;
      return;
    }

    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const requestItems = items;

    const timerId = window.setTimeout(() => {
      setPendingRequestId(requestId);
      fetchCartSummary({
        language: locale,
        currency,
        items: requestItems,
        signal: controller.signal,
      })
        .then((summary) => {
          if (requestId !== requestIdRef.current || controller.signal.aborted) {
            return;
          }
          setFetchState({
            summary,
            summaryKey: requestKey,
            errorKey: null,
            settledRequestId: requestId,
          });
        })
        .catch((error: unknown) => {
          if (
            requestId !== requestIdRef.current ||
            controller.signal.aborted ||
            isAbortError(error)
          ) {
            return;
          }
          setFetchState((previous) => ({
            ...previous,
            errorKey: requestKey,
            settledRequestId: requestId,
          }));
        });
    }, SUMMARY_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timerId);
      controller.abort();
    };
  }, [items, locale, currency, requestKey]);

  function applyNextItems(nextItems: CartItem[]) {
    setCartFeedback(null);
    if (nextItems.length === 0) {
      setFetchState(EMPTY_FETCH_STATE);
    }
    updateUrlItems(nextItems);
  }

  function handleToggleProduct(productId: number) {
    if (quantityById.has(productId)) {
      applyNextItems(removeBundleItem(items, productId));
    } else {
      applyNextItems(setBundleQuantity(items, productId, MIN_CART_QUANTITY));
    }
  }

  function handleQuantityChange(productId: number, quantity: number) {
    applyNextItems(setBundleQuantity(items, productId, quantity));
  }

  function handleRemoveItem(productId: number) {
    applyNextItems(removeBundleItem(items, productId));
  }

  function handleStartOver() {
    applyNextItems([]);
  }

  function handleRetry() {
    setFetchState((previous) => ({ ...previous, errorKey: null }));
    setRefreshNonce((nonce) => nonce + 1);
  }

  const hasError = !isEmpty && fetchState.errorKey === requestKey;
  const isUpToDate =
    !isEmpty &&
    fetchState.summary !== null &&
    fetchState.summaryKey === requestKey &&
    fetchState.settledRequestId >= pendingRequestId;
  const isLoading = !isEmpty && !hasError && !isUpToDate;
  const summary = fetchState.summary;
  const summaryCurrency: Currency = summary
    ? fromApiCurrency(summary.currency)
    : currency;
  const summaryById = new Map(
    summary?.items.map((item) => [item.productId, item]) ?? [],
  );
  const hasQuoteOnly =
    summary?.items.some((line) => line.status === "quoteOnly") ?? false;

  const totalsAnnouncement =
    !isEmpty && summary !== null
      ? formatTemplate(labels.totalsAnnouncement, {
          total: formatPrice(summary.total, summaryCurrency),
        })
      : "";

  function handleAddAllToCart() {
    if (!summary || isLoading || hasError) return;

    const availableItems: CartItem[] = [];
    for (const item of items) {
      const line = summaryById.get(item.productId);
      if (line?.status === "available") {
        availableItems.push({
          productId: item.productId,
          quantity: item.quantity,
        });
      }
    }

    if (availableItems.length === 0) {
      setCartFeedback({ kind: "empty", message: labels.nothingToAdd });
      return;
    }

    const result = addManyToCart(availableItems);
    if (!result.ok) {
      setCartFeedback({
        kind: "error",
        message:
          result.error === "cartFull"
            ? labels.cartFullError
            : labels.cartStorageError,
      });
      return;
    }

    const addedCount = availableItems.length;
    setCartFeedback({
      kind: "added",
      message: formatTemplate(
        addedCount === 1
          ? labels.addedToCartSingular
          : labels.addedToCartPlural,
        { count: addedCount },
      ),
    });
  }

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <p
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {totalsAnnouncement}
      </p>

      <div className="min-w-0 flex-1 space-y-8">
        {categories.map((category, index) => {
          const headingId = `bundle-category-${category.id}`;
          return (
            <section
              key={category.id}
              aria-labelledby={headingId}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2
                  id={headingId}
                  className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-foreground sm:text-xl"
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
                  >
                    {index + 1}
                  </span>
                  <span>{category.name}</span>
                </h2>

                {category.totalCount > category.products.length && (
                  <Link
                    href={`/${locale}/categories/${category.slug}`}
                    className="inline-flex min-h-10 items-center text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
                  >
                    {formatTemplate(labels.seeAllInCategory, {
                      count: category.totalCount,
                    })}
                  </Link>
                )}
              </div>

              {category.products.length === 0 ? (
                <p className="rounded-xl border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
                  {labels.noProducts}
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {category.products.map((product) => {
                    const chosenQuantity = quantityById.get(product.id);
                    const isChosen = chosenQuantity !== undefined;
                    const line = summaryById.get(product.id);
                    const chosenPrice =
                      line?.quantity === chosenQuantity &&
                      (line?.tierMinQuantity != null ||
                        line?.resellerLevel != null)
                        ? line.unitPrice
                        : null;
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
                      <article
                        key={product.id}
                        className={cn(
                          "flex flex-col gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors motion-reduce:transition-none",
                          isChosen && "border-primary ring-1 ring-primary/30",
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className="stay-light relative size-16 shrink-0 overflow-hidden rounded-lg bg-image-well">
                            {product.imageUrl ? (
                              <Image
                                src={product.imageUrl}
                                alt=""
                                fill
                                sizes="64px"
                                className="object-contain p-1"
                              />
                            ) : (
                              <div
                                className="flex size-full items-center justify-center text-muted-foreground"
                                aria-hidden="true"
                              >
                                <PackageIcon className="size-6 opacity-40" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <h3 className="line-clamp-2 text-sm leading-snug font-medium text-card-foreground">
                              <Link
                                href={`/${locale}/products/${product.slug}`}
                                className="hover:text-primary-text hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                              >
                                {product.name}
                              </Link>
                            </h3>

                            <div>
                              {product.isQuoteOnly || originalPrice === null ? (
                                <p className="inline-flex rounded-full border border-dashed border-primary/60 px-2 py-0.5 text-xs font-semibold text-primary-text">
                                  {labels.productQuoteOnly}
                                </p>
                              ) : chosenPrice !== null ? (
                                <p className="text-sm font-bold price text-sale-text">
                                  {formatPrice(chosenPrice, summaryCurrency)}
                                </p>
                              ) : hasSale &&
                                salePrice !== null &&
                                product.sale ? (
                                <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                                  <span className="text-sm font-bold price text-sale-text">
                                    {formatPrice(salePrice, currency)}
                                  </span>
                                  <span className="rounded-full bg-(--sale) px-1.5 py-0.5 text-[11px] leading-none font-bold price text-white">
                                    -{product.sale.percent}%
                                  </span>
                                  <span className="w-full text-xs price text-muted-foreground line-through">
                                    <span className="sr-only">
                                      {labels.originalPrice}{" "}
                                    </span>
                                    {formatPrice(originalPrice, currency)}
                                  </span>
                                </div>
                              ) : (
                                <p className="text-sm font-bold price text-primary-text">
                                  {formatPrice(originalPrice, currency)}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-auto space-y-2.5 pt-1">
                          <Button
                            type="button"
                            variant={isChosen ? "default" : "outline"}
                            // The name says the state and what a press does, so no aria-pressed:
                            // a pressed state on a label that changes is read twice.
                            aria-label={formatTemplate(
                              isChosen
                                ? labels.chosenProduct
                                : labels.chooseProduct,
                              { name: product.name },
                            )}
                            onClick={() => handleToggleProduct(product.id)}
                            className="min-h-11 w-full cursor-pointer sm:min-h-10"
                          >
                            {isChosen && (
                              <CheckIcon
                                className="size-4"
                                aria-hidden="true"
                              />
                            )}
                            <span>
                              {isChosen ? labels.chosen : labels.choose}
                            </span>
                          </Button>

                          {isChosen && (
                            <div className="flex justify-center">
                              <QuantityStepper
                                value={chosenQuantity}
                                onChange={(next) =>
                                  handleQuantityChange(product.id, next)
                                }
                                inputAriaLabel={formatTemplate(
                                  labels.quantityLabel,
                                  { name: product.name },
                                )}
                                decreaseLabel={formatTemplate(
                                  labels.decreaseQuantity,
                                  { name: product.name },
                                )}
                                increaseLabel={formatTemplate(
                                  labels.increaseQuantity,
                                  { name: product.name },
                                )}
                              />
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {!isEmpty && isSummaryBelow && (
        // Leaves the corner to the Zalo and call buttons (size-12 at right-4, sm:right-6).
        <div className="fixed right-[5.25rem] bottom-4 left-4 z-30 flex items-center justify-between gap-3 rounded-xl border border-border bg-card py-2 pr-2 pl-4 shadow-lg ring-1 ring-black/5 sm:right-[6.5rem] sm:bottom-6 sm:left-6 lg:hidden">
          <div className="min-w-0 text-sm leading-tight">
            <p className="truncate text-muted-foreground">
              {formatTemplate(
                items.length === 1
                  ? labels.itemCountSingular
                  : labels.itemCountPlural,
                { count: items.length },
              )}
            </p>
            {summary !== null && (
              <p
                className={cn(
                  "truncate font-bold price text-foreground",
                  isLoading && "opacity-60",
                )}
              >
                {formatPrice(summary.total, summaryCurrency)}
              </p>
            )}
          </div>
          <a
            href="#bundle-summary"
            className={cn(
              buttonVariants({ size: "lg" }),
              "min-h-11 shrink-0 px-4 font-semibold",
            )}
          >
            {labels.viewSet}
          </a>
        </div>
      )}

      <aside
        id="bundle-summary"
        ref={summaryRef}
        aria-labelledby="bundle-summary-heading"
        className="w-full shrink-0 space-y-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-[calc(var(--shop-sticky-h)+1.5rem)] lg:w-[22rem]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="bundle-summary-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {labels.summaryHeading}
          </h2>
          {!isEmpty && (
            <p className="text-sm text-muted-foreground">
              {formatTemplate(
                items.length === 1
                  ? labels.itemCountSingular
                  : labels.itemCountPlural,
                { count: items.length },
              )}
            </p>
          )}
        </div>

        {isEmpty ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {labels.emptySummary}
          </p>
        ) : (
          <>
            {hasError && (
              <div
                role="alert"
                className="space-y-2.5 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                <p className="flex items-start gap-2 font-medium">
                  <AlertTriangleIcon
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{labels.loadError}</span>
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRetry}
                  className="min-h-11 w-full cursor-pointer bg-background sm:min-h-10"
                >
                  {labels.retry}
                </Button>
              </div>
            )}

            <ul
              aria-busy={isLoading}
              className="divide-y divide-border border-t border-border"
            >
              {items.map((item) => {
                const summaryItem = summaryById.get(item.productId);
                const resolvedProduct =
                  summaryItem?.product ??
                  productById.get(item.productId) ??
                  null;
                const isUnavailable =
                  summaryItem !== undefined &&
                  (summaryItem.status === "unavailable" ||
                    summaryItem.product === null);
                const removeTargetName = resolvedProduct
                  ? resolvedProduct.name
                  : labels.unavailable;
                const isLineStale =
                  isLoading ||
                  (summaryItem !== undefined &&
                    summaryItem.quantity !== item.quantity);

                return (
                  <li
                    key={item.productId}
                    className="flex items-start justify-between gap-2 py-3 text-sm"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      {isUnavailable ? (
                        <p className="font-medium text-destructive">
                          {labels.unavailable}
                        </p>
                      ) : resolvedProduct ? (
                        <p className="leading-snug font-medium break-words text-foreground">
                          <Link
                            href={`/${locale}/products/${resolvedProduct.slug}`}
                            className="hover:text-primary-text hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {resolvedProduct.name}
                          </Link>{" "}
                          <span className="price whitespace-nowrap text-muted-foreground">
                            × {item.quantity}
                          </span>
                        </p>
                      ) : (
                        <div className="flex items-center gap-2">
                          <div className="h-4 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                          <span className="price whitespace-nowrap text-muted-foreground">
                            × {item.quantity}
                          </span>
                        </div>
                      )}

                      {summaryItem === undefined ? (
                        !hasError && (
                          <div className="h-4 w-20 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                        )
                      ) : summaryItem.status === "available" ? (
                        summaryItem.lineTotal !== null && (
                          <p
                            className={cn(
                              "font-semibold price text-foreground transition-opacity motion-reduce:transition-none",
                              isLineStale && "opacity-60",
                            )}
                          >
                            {formatPrice(
                              summaryItem.lineTotal,
                              summaryCurrency,
                            )}
                          </p>
                        )
                      ) : summaryItem.status === "quoteOnly" ? (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                          <span className="font-medium text-primary-text">
                            {labels.quoteOnly}
                          </span>
                          <Link
                            href={`/${locale}/quote-request?product=${item.productId}`}
                            className="inline-flex min-h-11 items-center font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                          >
                            {labels.requestQuote}
                          </Link>
                        </div>
                      ) : summaryItem.status === "outOfStock" ? (
                        <p className="text-xs font-medium text-destructive">
                          {labels.outOfStock}
                        </p>
                      ) : summaryItem.status === "notEnoughStock" ? (
                        <div className="space-y-0.5">
                          {summaryItem.lineTotal !== null && (
                            <p
                              className={cn(
                                "font-semibold price text-foreground transition-opacity motion-reduce:transition-none",
                                isLineStale && "opacity-60",
                              )}
                            >
                              {formatPrice(
                                summaryItem.lineTotal,
                                summaryCurrency,
                              )}
                            </p>
                          )}
                          {summaryItem.maxQuantity !== null && (
                            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                              {formatTemplate(
                                summaryItem.maxQuantity === 1
                                  ? labels.notEnoughStockSingular
                                  : labels.notEnoughStockPlural,
                                { count: summaryItem.maxQuantity },
                              )}
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={formatTemplate(labels.removeProduct, {
                        name: removeTargetName,
                      })}
                      onClick={() => handleRemoveItem(item.productId)}
                      className="-mr-2 size-11 shrink-0 cursor-pointer text-muted-foreground hover:text-destructive sm:size-8"
                    >
                      <XIcon className="size-4" aria-hidden="true" />
                    </Button>
                  </li>
                );
              })}
            </ul>

            {summary !== null ? (
              <dl
                aria-busy={isLoading}
                className={cn(
                  "space-y-2 border-t border-border pt-3 text-sm transition-opacity motion-reduce:transition-none",
                  isLoading && "opacity-60",
                )}
              >
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">{labels.subtotal}</dt>
                  <dd className="font-medium price text-foreground">
                    {formatPrice(summary.subtotal, summaryCurrency)}
                  </dd>
                </div>

                {summary.savings > 0 && (
                  <div className="flex items-baseline justify-between gap-4 text-sale-text">
                    <dt>{labels.savings}</dt>
                    <dd className="font-medium price">
                      -{formatPrice(summary.savings, summaryCurrency)}
                    </dd>
                  </div>
                )}

                <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3">
                  <dt className="text-base font-bold text-foreground">
                    {labels.total}
                  </dt>
                  <dd className="text-xl font-bold price text-foreground">
                    {formatPrice(summary.total, summaryCurrency)}
                  </dd>
                </div>
              </dl>
            ) : !hasError ? (
              <div
                aria-busy="true"
                className="space-y-2.5 border-t border-border pt-3"
              >
                <div className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-6 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
              </div>
            ) : null}

            <div className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
              <p>{labels.shippingNote}</p>
              {hasQuoteOnly && <p>{labels.quoteOnlyNote}</p>}
            </div>

            <div className="space-y-3 pt-1">
              <Button
                type="button"
                size="lg"
                disabled={isLoading || hasError || summary === null}
                onClick={handleAddAllToCart}
                className="min-h-11 w-full cursor-pointer text-base font-semibold sm:min-h-10"
              >
                {labels.addAllToCart}
              </Button>

              {cartFeedback?.kind === "added" && (
                <div
                  role="status"
                  className="space-y-1.5 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5 text-sm text-foreground"
                >
                  <p className="font-medium">{cartFeedback.message}</p>
                  <Link
                    href={`/${locale}/cart`}
                    className="inline-flex min-h-10 items-center font-semibold text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                  >
                    {labels.viewCart}
                  </Link>
                </div>
              )}

              {cartFeedback?.kind === "empty" && (
                <div
                  role="status"
                  className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2.5 text-sm text-foreground"
                >
                  {cartFeedback.message}
                </div>
              )}

              {cartFeedback?.kind === "error" && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm font-medium text-destructive"
                >
                  {cartFeedback.message}
                </div>
              )}
            </div>

            <div className="border-t border-border pt-4">
              <QuotePdfDownload
                language={locale}
                currency={currency}
                items={items}
                labels={quotePdfLabels}
                disabled={isLoading}
              />
            </div>

            <Button
              type="button"
              variant="ghost"
              onClick={handleStartOver}
              className="min-h-11 w-full cursor-pointer text-muted-foreground hover:text-foreground sm:min-h-10"
            >
              {labels.startOver}
            </Button>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {labels.shareHint}
            </p>
          </>
        )}
      </aside>
    </div>
  );
}
