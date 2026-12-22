"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangleIcon, ShoppingCartIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  readCart,
  removeFromCart,
  setCartQuantity,
  type CartItem,
} from "@/lib/cart/cart-storage";
import {
  fetchCartSummary,
  prefetchCartSummary,
  type CartSummary,
} from "@/lib/cart/cart-summary";
import { useCart } from "@/lib/cart/use-cart";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

import type { CartLabels } from "../types";
import { CartLineItem } from "./cart-line-item";
import { CartPageSkeleton } from "./cart-skeleton";
import { CartSummaryCard } from "./cart-summary-card";

const QUANTITY_DEBOUNCE_MS = 300;

type CartViewProps = {
  locale: Locale;
  currency: Currency;
  labels: CartLabels;
  emptyCategories: ReactNode;
};

type FetchState = {
  summary: CartSummary | null;
  summaryKey: string | null;
  errorKey: string | null;
  settledRequestId: number;
};

type PendingFocusTarget =
  { kind: "remove"; productId: number } | { kind: "heading" };

function serializeCartItems(items: readonly CartItem[]): string {
  return items.map((item) => `${item.productId}:${item.quantity}`).join(",");
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export function CartView({
  locale,
  currency,
  labels,
  emptyCategories,
}: CartViewProps) {
  // Start POST /api/cart/summary on the first browser render without changing the hydrated skeleton.
  useState(() => {
    if (typeof window !== "undefined") {
      const storedItems = readCart();
      if (storedItems.length > 0) {
        prefetchCartSummary({
          language: locale,
          currency,
          items: storedItems,
        });
      }
    }
    return null;
  });

  const { items, totalQuantity, isLoaded } = useCart();
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [pendingRequestId, setPendingRequestId] = useState(0);
  const [storageError, setStorageError] = useState(false);
  const [fetchState, setFetchState] = useState<FetchState>({
    summary: null,
    summaryKey: null,
    errorKey: null,
    settledRequestId: 0,
  });

  const requestIdRef = useRef(0);
  const debounceNextFetchRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const removeButtonRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const pendingFocusRef = useRef<PendingFocusTarget | null>(null);

  const cartKey = serializeCartItems(items);
  const requestKey = `${locale}:${currency}:${cartKey}#${refreshNonce}`;
  const isEmpty = isLoaded && items.length === 0;

  // Refresh prices when returning to the tab or restoring the page from bfcache.
  useEffect(() => {
    const triggerRefresh = () => {
      debounceNextFetchRef.current = false;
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

  // Re-runs on every cart, locale, currency, or refresh change — and whenever Next.js unhides this page.
  useEffect(() => {
    if (!isLoaded || items.length === 0) {
      requestIdRef.current += 1;
      debounceNextFetchRef.current = false;
      return;
    }

    const delay = debounceNextFetchRef.current ? QUANTITY_DEBOUNCE_MS : 0;
    debounceNextFetchRef.current = false;

    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const requestItems = items;

    const runFetch = () => {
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
    };

    if (delay === 0) {
      queueMicrotask(() => {
        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }
        setPendingRequestId(requestId);
        runFetch();
      });
      return () => {
        controller.abort();
      };
    }

    const timerId = window.setTimeout(() => {
      setPendingRequestId(requestId);
      runFetch();
    }, delay);

    return () => {
      window.clearTimeout(timerId);
      controller.abort();
    };
  }, [isLoaded, items, locale, currency, requestKey]);

  // Moves focus after a line is removed from the DOM.
  useEffect(() => {
    const target = pendingFocusRef.current;
    if (!target) return;
    pendingFocusRef.current = null;

    if (
      target.kind === "remove" &&
      items.some((item) => item.productId === target.productId)
    ) {
      const button = removeButtonRefs.current.get(target.productId);
      if (button) {
        button.focus();
        return;
      }
    }

    headingRef.current?.focus();
  }, [items]);

  function registerRemoveButton(
    productId: number,
    element: HTMLButtonElement | null,
  ) {
    if (element) {
      removeButtonRefs.current.set(productId, element);
    } else {
      removeButtonRefs.current.delete(productId);
    }
  }

  function handleQuantityChange(productId: number, quantity: number) {
    debounceNextFetchRef.current = true;
    const result = setCartQuantity(productId, quantity);
    setStorageError(!result.ok);
  }

  function handleSetMaxQuantity(productId: number, maxQuantity: number) {
    debounceNextFetchRef.current = false;
    const result = setCartQuantity(productId, maxQuantity);
    setStorageError(!result.ok);
  }

  function handleRemove(productId: number) {
    const index = items.findIndex((item) => item.productId === productId);
    if (index >= 0 && index + 1 < items.length) {
      pendingFocusRef.current = {
        kind: "remove",
        productId: items[index + 1].productId,
      };
    } else if (index > 0) {
      pendingFocusRef.current = {
        kind: "remove",
        productId: items[index - 1].productId,
      };
    } else {
      pendingFocusRef.current = { kind: "heading" };
    }

    debounceNextFetchRef.current = false;
    const result = removeFromCart(productId);
    if (!result.ok) {
      pendingFocusRef.current = null;
      setStorageError(true);
      return;
    }
    if (result.items.length === 0) {
      setFetchState({
        summary: null,
        summaryKey: null,
        errorKey: null,
        settledRequestId: 0,
      });
    }
    setStorageError(false);
  }

  function handleRetry() {
    debounceNextFetchRef.current = false;
    setFetchState((previous) => ({ ...previous, errorKey: null }));
    setRefreshNonce((nonce) => nonce + 1);
  }

  if (!isLoaded) {
    return <CartPageSkeleton />;
  }

  const hasError = !isEmpty && fetchState.errorKey === requestKey;
  const isUpToDate =
    !isEmpty &&
    fetchState.summary !== null &&
    fetchState.summaryKey === requestKey &&
    fetchState.settledRequestId >= pendingRequestId;
  const isLoading = !isEmpty && !hasError && !isUpToDate;
  const summary = fetchState.summary;

  if (!isEmpty && summary === null && !hasError) {
    return <CartPageSkeleton />;
  }

  const summaryCurrency: Currency = summary?.currency === "usd" ? "USD" : "VND";
  const summaryById = new Map(
    summary?.items.map((item) => [item.productId, item]) ?? [],
  );
  const hasBlockingItems =
    summary !== null &&
    items.some((item) => {
      const line = summaryById.get(item.productId);
      return line !== undefined && line.status !== "available";
    });

  const totalsAnnouncement =
    !isEmpty && summary !== null
      ? summary.savings > 0
        ? formatTemplate(labels.totalsWithSavingsAnnouncement, {
            total: formatPrice(summary.total, summaryCurrency),
            savings: formatPrice(summary.savings, summaryCurrency),
          })
        : formatTemplate(labels.totalsAnnouncement, {
            total: formatPrice(summary.total, summaryCurrency),
          })
      : "";

  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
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

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-2xl font-bold tracking-tight text-foreground focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring sm:text-3xl"
        >
          {labels.title}
        </h1>
        {!isEmpty && (
          <p className="text-sm text-muted-foreground">
            {formatTemplate(
              totalQuantity === 1
                ? labels.itemCountSingular
                : labels.itemCountPlural,
              { count: totalQuantity },
            )}
          </p>
        )}
      </div>

      <p
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {totalsAnnouncement}
      </p>

      {storageError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive"
        >
          {labels.storageError}
        </div>
      )}

      {isEmpty ? (
        <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-12 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShoppingCartIcon className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground">
              {labels.emptyHeading}
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              {labels.emptyDescription}
            </p>
          </div>
          {emptyCategories}
        </section>
      ) : (
        <>
          {hasError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              <span className="inline-flex items-center gap-2 font-medium">
                <AlertTriangleIcon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{labels.loadError}</span>
              </span>
              <Button
                type="button"
                variant="outline"
                onClick={handleRetry}
                className="min-h-10 cursor-pointer bg-background px-4 sm:min-h-8"
              >
                {labels.retry}
              </Button>
            </div>
          )}

          {summary !== null && (
            <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
              <ul className="min-w-0 space-y-4">
                {items.map((cartItem) => {
                  const summaryItem = summaryById.get(cartItem.productId);
                  if (!summaryItem) {
                    return (
                      <li
                        key={cartItem.productId}
                        aria-busy="true"
                        className="flex gap-4 rounded-xl border border-border bg-card p-4"
                      >
                        <div className="size-20 shrink-0 animate-pulse rounded-lg bg-muted motion-reduce:animate-none sm:size-24" />
                        <div className="min-w-0 flex-1 space-y-3">
                          <div className="h-5 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                          <div className="h-4 w-28 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                        </div>
                      </li>
                    );
                  }

                  return (
                    <CartLineItem
                      key={cartItem.productId}
                      item={summaryItem}
                      displayQuantity={cartItem.quantity}
                      locale={locale}
                      currency={summaryCurrency}
                      labels={labels}
                      isPriceStale={
                        isLoading || summaryItem.quantity !== cartItem.quantity
                      }
                      onQuantityChange={handleQuantityChange}
                      onSetMaxQuantity={handleSetMaxQuantity}
                      onRemove={handleRemove}
                      registerRemoveButton={registerRemoveButton}
                    />
                  );
                })}
              </ul>

              <CartSummaryCard
                summary={summary}
                locale={locale}
                currency={summaryCurrency}
                labels={labels}
                isLoading={isLoading}
                hasError={hasError}
                hasBlockingItems={hasBlockingItems}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
