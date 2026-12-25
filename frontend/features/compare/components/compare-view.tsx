"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "cn";
import {
  AlertTriangleIcon,
  CheckIcon,
  CircleCheckIcon,
  CircleXIcon,
  PackageIcon,
  ScaleIcon,
  ShoppingCartIcon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button, buttonVariants } from "@/components/ui/button";
import { addToCart, MIN_CART_QUANTITY } from "@/lib/cart/cart-storage";
import { getDisplayPrice } from "@/lib/catalog/display-price";
import {
  fetchCompareProducts,
  type CompareProduct,
} from "@/lib/compare/compare-api";
import { useCompare } from "@/lib/compare/use-compare";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

import {
  buildCompareAttributeRows,
  buildCompareSpecRows,
  filterCompareRows,
} from "../compare-helpers";
import {
  COMPARE_IDS_PARAM,
  readCompareIdsParam,
  removeCompareId,
  writeCompareIdsParam,
} from "../compare-ids";
import type { CompareLabels } from "../types";
import { ComparePageSkeleton } from "./compare-skeleton";

type CompareViewProps = {
  locale: Locale;
  currency: Currency;
  labels: CompareLabels;
  specLabels: Record<string, string>;
  specValues: Record<string, string>;
  emptyCategories: ReactNode;
};

type FetchState = {
  products: CompareProduct[];
  requestKey: string | null;
  errorKey: string | null;
};

type CartFeedback = {
  kind: "added" | "error";
  message: string;
};

const EMPTY_IDS: number[] = [];

const EMPTY_FETCH_STATE: FetchState = {
  products: [],
  requestKey: null,
  errorKey: null,
};

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

function updateUrlCompareIds(nextIds: readonly number[]): void {
  const nextParams = new URLSearchParams(window.location.search);
  const serialized = writeCompareIdsParam(nextIds);
  if (serialized) {
    nextParams.set(COMPARE_IDS_PARAM, serialized);
  } else {
    nextParams.delete(COMPARE_IDS_PARAM);
  }
  const query = nextParams.toString();
  const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
  window.history.replaceState(null, "", nextUrl);
}

export function CompareView({
  locale,
  currency,
  labels,
  specLabels,
  specValues,
  emptyCategories,
}: CompareViewProps) {
  const searchParams = useSearchParams();
  const { ids: storedIds, isLoaded, replace, clear } = useCompare();

  const idsParam = searchParams.get(COMPARE_IDS_PARAM);
  const hasUrlParam = idsParam !== null;
  const urlIds = useMemo(() => readCompareIdsParam(idsParam), [idsParam]);
  const activeIds = useMemo(
    () => (hasUrlParam ? urlIds : isLoaded ? storedIds : EMPTY_IDS),
    [hasUrlParam, urlIds, isLoaded, storedIds],
  );
  const activeIdsKey = writeCompareIdsParam(activeIds);

  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [fetchState, setFetchState] = useState<FetchState>(EMPTY_FETCH_STATE);
  const [cartFeedbackById, setCartFeedbackById] = useState<
    Record<number, CartFeedback>
  >({});

  const requestIdRef = useRef(0);
  const requestKey = `${locale}:${activeIdsKey}#${refreshNonce}`;

  // When opened directly at /compare without ?ids=, adopt the stored list into the address bar.
  useEffect(() => {
    if (!hasUrlParam && isLoaded && storedIds.length > 0) {
      updateUrlCompareIds(storedIds);
    }
  }, [hasUrlParam, isLoaded, storedIds]);

  // Refresh stock and sale prices when returning to the tab or restoring from bfcache.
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

  useEffect(() => {
    if (!hasUrlParam && !isLoaded) return;
    if (activeIds.length === 0) {
      requestIdRef.current += 1;
      return;
    }

    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    fetchCompareProducts({
      ids: activeIds,
      language: locale,
      signal: controller.signal,
    })
      .then((products) => {
        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }
        setFetchState({
          products,
          requestKey,
          errorKey: null,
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
        }));
      });

    return () => {
      controller.abort();
    };
  }, [hasUrlParam, isLoaded, activeIds, locale, requestKey]);

  function handleRemoveProduct(productId: number) {
    const baseIds = isUpToDate
      ? products.map((product) => product.id)
      : activeIds;
    const nextIds = removeCompareId(baseIds, productId);
    replace(nextIds);
    updateUrlCompareIds(nextIds);
    if (nextIds.length === 0) {
      setFetchState(EMPTY_FETCH_STATE);
    }
  }

  function handleClearAll() {
    clear();
    updateUrlCompareIds([]);
    setFetchState(EMPTY_FETCH_STATE);
  }

  function handleRetry() {
    setFetchState((previous) => ({ ...previous, errorKey: null }));
    setRefreshNonce((nonce) => nonce + 1);
  }

  function handleAddToCart(productId: number) {
    const result = addToCart(productId, MIN_CART_QUANTITY);
    setCartFeedbackById((previous) => ({
      ...previous,
      [productId]: result.ok
        ? { kind: "added", message: labels.addedToCart }
        : {
            kind: "error",
            message:
              result.error === "cartFull"
                ? labels.cartFullError
                : labels.cartStorageError,
          },
    }));
  }

  const waitingForStorage = !hasUrlParam && !isLoaded;
  const hasError = activeIds.length > 0 && fetchState.errorKey === requestKey;
  const isUpToDate =
    activeIds.length > 0 && fetchState.requestKey === requestKey;
  const isLoading =
    waitingForStorage || (activeIds.length > 0 && !hasError && !isUpToDate);

  const productsById = new Map(
    fetchState.products.map((product) => [product.id, product]),
  );
  const products = activeIds
    .map((id) => productsById.get(id))
    .filter((product): product is CompareProduct => product !== undefined);

  const allRows =
    products.length === 0
      ? []
      : [
          ...buildCompareAttributeRows(products, {
            availability: labels.availability,
            inStock: labels.inStock,
            outOfStock: labels.outOfStock,
            brand: labels.brand,
            category: labels.category,
            warranty: labels.warranty,
            warrantyMonths: labels.warrantyMonths,
          }),
          ...buildCompareSpecRows(products, specLabels, specValues),
        ];

  const visibleRows = filterCompareRows(
    allRows,
    differencesOnly,
    products.length,
  );

  if (waitingForStorage || (isLoading && products.length === 0)) {
    return <ComparePageSkeleton />;
  }

  const isEmpty =
    activeIds.length === 0 || (isUpToDate && products.length === 0);

  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-11 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {labels.breadcrumb}
          </li>
        </ol>
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {labels.title}
          </h1>
          {!isEmpty && (
            <p className="text-sm text-muted-foreground">
              {formatTemplate(labels.count, { count: products.length })}
              {products.length === 1 ? ` · ${labels.addOneMore}` : ""}
            </p>
          )}
        </div>

        {!isEmpty && !hasError && (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              role="switch"
              aria-checked={differencesOnly && products.length >= 2}
              disabled={products.length < 2}
              onClick={() => setDifferencesOnly((value) => !value)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none sm:min-h-10"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors motion-reduce:transition-none",
                  differencesOnly && products.length >= 2
                    ? "bg-primary"
                    : "ui-switch-off",
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-[translate] duration-150 motion-reduce:transition-none",
                    differencesOnly && products.length >= 2
                      ? "translate-x-5"
                      : "translate-x-0",
                  )}
                />
              </span>
              <span>{labels.differencesOnly}</span>
            </button>

            <Button
              type="button"
              variant="outline"
              onClick={handleClearAll}
              className="min-h-11 cursor-pointer bg-card px-4 sm:min-h-10"
            >
              {labels.clearAll}
            </Button>
          </div>
        )}
      </div>

      {hasError && (
        <div
          role="alert"
          className="space-y-4 tile-3d border-destructive/30 p-6 text-sm"
        >
          <p className="flex items-start gap-2.5 font-medium text-destructive">
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <span>{labels.loadError}</span>
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={handleRetry}
            className="min-h-11 cursor-pointer bg-card px-5 sm:min-h-10"
          >
            {labels.retry}
          </Button>
        </div>
      )}

      {!hasError && isEmpty && (
        <section className="space-y-4 tile-3d px-6 py-12 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted text-primary-text">
            <ScaleIcon className="size-7" aria-hidden="true" />
          </div>
          <div className="mx-auto max-w-md space-y-1.5">
            <h2 className="text-lg font-bold text-foreground">
              {labels.emptyHeading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {labels.emptyDescription}
            </p>
          </div>
          {emptyCategories}
        </section>
      )}

      {!hasError && !isEmpty && (
        <div
          aria-busy={isLoading}
          className={cn(
            "min-w-0 overflow-hidden tile-3d transition-opacity motion-reduce:transition-none",
            isLoading && "opacity-75",
          )}
        >
          <div className="relative overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th
                    scope="col"
                    className="sticky left-0 z-10 w-28 min-w-28 border-r border-border bg-muted px-3 py-4 align-bottom text-xs font-bold tracking-wide text-muted-foreground uppercase shadow-[2px_0_6px_-4px_rgb(0_0_0/0.12)] sm:w-44 sm:min-w-44 sm:px-4"
                  >
                    {labels.productColumn}
                  </th>

                  {products.map((product) => {
                    const price = getDisplayPrice(product, currency);
                    const feedback = cartFeedbackById[product.id];

                    return (
                      <th
                        key={product.id}
                        scope="col"
                        className="min-w-[196px] border-r border-border bg-card p-3 align-top font-normal last:border-r-0 sm:min-w-[224px] sm:p-4"
                      >
                        <div className="flex h-full flex-col gap-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-mono text-xs text-muted-foreground">
                              {product.sku}
                            </span>
                            <button
                              type="button"
                              aria-label={formatTemplate(labels.removeProduct, {
                                name: product.name,
                              })}
                              onClick={() => handleRemoveProduct(product.id)}
                              className="-mr-1.5 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:size-10"
                            >
                              <XIcon className="size-4" aria-hidden="true" />
                            </button>
                          </div>

                          <Link
                            href={`/${locale}/products/${product.slug}`}
                            tabIndex={-1}
                            aria-hidden="true"
                            className="stay-light relative mx-auto block aspect-square w-full max-w-36 overflow-hidden rounded-xl bg-image-well"
                          >
                            {product.imageUrl ? (
                              <Image
                                src={product.imageUrl}
                                alt=""
                                fill
                                sizes="144px"
                                className="object-contain p-3"
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center text-muted-foreground">
                                <PackageIcon className="size-8 opacity-40" />
                              </div>
                            )}

                            {price.kind === "sale" && (
                              <span className="absolute top-2 left-2 rounded-full bg-(--sale) px-2 py-0.5 text-xs font-bold price text-white">
                                -{price.percent}%
                              </span>
                            )}
                          </Link>

                          <Link
                            href={`/${locale}/products/${product.slug}`}
                            className="line-clamp-2 min-h-[2.6em] text-sm leading-snug font-bold text-foreground hover:text-primary-text hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-[15px]"
                          >
                            {product.name}
                          </Link>

                          <div>
                            {price.kind === "quote" ? (
                              <p className="inline-flex rounded-full border border-dashed border-primary/60 px-2.5 py-0.5 text-xs font-semibold text-primary-text sm:text-sm">
                                {labels.quoteOnly}
                              </p>
                            ) : price.kind === "sale" ? (
                              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <span className="text-lg font-bold price text-sale-text">
                                  {formatPrice(price.price, currency)}
                                </span>
                                <span className="text-xs price text-muted-foreground line-through">
                                  <span className="sr-only">
                                    {labels.originalPrice}{" "}
                                  </span>
                                  {formatPrice(price.original, currency)}
                                </span>
                              </div>
                            ) : (
                              <p className="text-lg font-bold price text-primary-text">
                                {formatPrice(price.price, currency)}
                              </p>
                            )}
                          </div>

                          <div className="mt-auto space-y-2 pt-1">
                            {price.kind === "quote" ? (
                              <Link
                                href={`/${locale}/quote-request?product=${product.id}`}
                                className={cn(
                                  buttonVariants({ variant: "outline" }),
                                  "min-h-11 w-full border-primary/50 bg-card font-semibold text-primary-text hover:bg-muted sm:min-h-10 dark:border-primary/50 dark:bg-card dark:hover:bg-muted",
                                )}
                              >
                                {labels.requestQuote}
                              </Link>
                            ) : product.inStock ? (
                              <button
                                type="button"
                                onClick={() => handleAddToCart(product.id)}
                                className="button-sheen inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-10"
                              >
                                <ShoppingCartIcon
                                  className="size-4 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{labels.addToCart}</span>
                              </button>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                disabled
                                className="min-h-11 w-full sm:min-h-10"
                              >
                                {labels.outOfStock}
                              </Button>
                            )}

                            {feedback &&
                              (feedback.kind === "added" ? (
                                <div
                                  role="status"
                                  className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                                >
                                  <span className="inline-flex items-center gap-1">
                                    <CheckIcon
                                      className="size-3.5 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>{feedback.message}</span>
                                  </span>
                                  <Link
                                    href={`/${locale}/cart`}
                                    className="inline-flex min-h-11 items-center font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                                  >
                                    {labels.viewCart}
                                  </Link>
                                </div>
                              ) : (
                                <p
                                  role="alert"
                                  className="text-xs font-medium text-destructive"
                                >
                                  {feedback.message}
                                </p>
                              ))}
                          </div>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {visibleRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={products.length + 1}
                      className="px-4 py-8 text-center text-sm text-muted-foreground"
                    >
                      {labels.allSpecsSame}
                    </td>
                  </tr>
                ) : (
                  visibleRows.map((row, rowIndex) => {
                    const isEven = rowIndex % 2 === 1;
                    return (
                      <tr
                        key={row.key}
                        className={isEven ? "bg-muted" : "bg-card"}
                      >
                        <th
                          scope="row"
                          className={cn(
                            "sticky left-0 z-10 w-28 min-w-28 border-r border-border px-3 py-3 align-top text-xs font-semibold break-words text-muted-foreground shadow-[2px_0_6px_-4px_rgb(0_0_0/0.12)] sm:w-44 sm:min-w-44 sm:px-4 sm:text-sm",
                            isEven ? "bg-secondary" : "bg-muted",
                          )}
                        >
                          {row.label}
                        </th>

                        {row.values.map((value, columnIndex) => {
                          const product = products[columnIndex];
                          if (row.kind === "availability" && product) {
                            return (
                              <td
                                key={product.id}
                                className="border-r border-border px-3 py-3 align-top last:border-r-0 sm:px-4"
                              >
                                {product.inStock ? (
                                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                                    <CircleCheckIcon
                                      className="size-4 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>{labels.inStock}</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1.5 font-medium text-muted-foreground">
                                    <CircleXIcon
                                      className="size-4 shrink-0"
                                      aria-hidden="true"
                                    />
                                    <span>{labels.outOfStock}</span>
                                  </span>
                                )}
                              </td>
                            );
                          }

                          return (
                            <td
                              key={product?.id ?? columnIndex}
                              className="border-r border-border px-3 py-3 align-top break-words text-foreground last:border-r-0 sm:px-4"
                            >
                              {value ? (
                                value
                              ) : (
                                <span className="text-muted-foreground">
                                  <span aria-hidden="true">—</span>
                                  <span className="sr-only">
                                    {labels.notSpecified}
                                  </span>
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
