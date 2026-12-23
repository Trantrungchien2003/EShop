import type { CartItem } from "@/lib/cart/cart-storage";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export type CartItemStatus =
  "available" | "notEnoughStock" | "outOfStock" | "quoteOnly" | "unavailable";

export type DiscountCodeErrorReason =
  | "notFound"
  | "notStarted"
  | "ended"
  | "usedUp"
  | "belowMinimum"
  | "notForCurrency"
  | "notBetter";

export type AppliedDiscountCode = {
  code: string;
  amount: number;
};

export type DiscountCodeError = {
  reason: DiscountCodeErrorReason;
  minimum: number | null;
};

export type CartSummaryItem = {
  productId: number;
  product: CatalogProduct | null;
  quantity: number;
  status: CartItemStatus;
  maxQuantity: number | null;
  unitPrice: number | null;
  tierMinQuantity: number | null;
  resellerLevel: number | null;
  originalUnitPrice: number | null;
  codeDiscount: number | null;
  lineTotal: number | null;
  lineSavings: number | null;
};

export type CartSummary = {
  currency: "vnd" | "usd";
  items: CartSummaryItem[];
  subtotal: number;
  codeDiscount: number;
  savings: number;
  total: number;
  discountCode: AppliedDiscountCode | null;
  discountCodeError: DiscountCodeError | null;
  canCheckOut: boolean;
};

export const CART_SUMMARY_PREFETCH_TTL_MS = 5_000;

export type PrefetchCartSummaryParams = {
  language: Locale;
  currency: Currency;
  items: readonly CartItem[];
  discountCode?: string | null;
};

export type FetchCartSummaryParams = PrefetchCartSummaryParams & {
  signal?: AbortSignal;
};

type PrefetchedSummary = {
  promise: Promise<CartSummary>;
  controller: AbortController;
  createdAt: number;
};

const prefetchedSummaries = new Map<string, PrefetchedSummary>();

function normalizeRequestDiscountCode(
  discountCode?: string | null,
): string | undefined {
  if (!discountCode) return undefined;
  const trimmed = discountCode.trim().toUpperCase();
  return trimmed.length > 0 ? trimmed.slice(0, 30) : undefined;
}

function buildCartSummaryKey({
  language,
  currency,
  items,
  discountCode,
}: PrefetchCartSummaryParams): string {
  const serializedItems = items
    .map(({ productId, quantity }) => `${productId}:${quantity}`)
    .join(",");
  const normalizedCode = normalizeRequestDiscountCode(discountCode) ?? "";
  return `${language}|${currency.toLowerCase()}|${normalizedCode}|${serializedItems}`;
}

function pruneExpiredPrefetches(now: number): void {
  for (const [key, entry] of prefetchedSummaries) {
    if (now - entry.createdAt >= CART_SUMMARY_PREFETCH_TTL_MS) {
      prefetchedSummaries.delete(key);
      entry.controller.abort();
    }
  }
}

function abortOtherPrefetches(keepKey: string): void {
  for (const [key, entry] of prefetchedSummaries) {
    if (key !== keepKey) {
      prefetchedSummaries.delete(key);
      entry.controller.abort();
    }
  }
}

function createAbortError(): DOMException {
  return new DOMException("The operation was aborted.", "AbortError");
}

function withAbortSignal<T>(
  promise: Promise<T>,
  controller: AbortController,
  signal?: AbortSignal,
): Promise<T> {
  if (!signal) {
    return promise;
  }

  if (signal.aborted) {
    controller.abort();
    return Promise.reject(createAbortError());
  }

  return new Promise<T>((resolve, reject) => {
    const handleAbort = () => {
      controller.abort();
      reject(createAbortError());
    };

    signal.addEventListener("abort", handleAbort, { once: true });

    promise.then(
      (value) => {
        signal.removeEventListener("abort", handleAbort);
        if (!signal.aborted) {
          resolve(value);
        }
      },
      (error: unknown) => {
        signal.removeEventListener("abort", handleAbort);
        if (!signal.aborted) {
          reject(error);
        }
      },
    );
  });
}

async function requestCartSummary({
  language,
  currency,
  items,
  discountCode,
  signal,
}: FetchCartSummaryParams): Promise<CartSummary> {
  const normalizedCode = normalizeRequestDiscountCode(discountCode);
  const body: {
    language: Locale;
    currency: string;
    items: { productId: number; quantity: number }[];
    discountCode?: string;
  } = {
    language,
    currency: currency.toLowerCase(),
    items: items.map(({ productId, quantity }) => ({ productId, quantity })),
  };
  if (normalizedCode) {
    body.discountCode = normalizedCode;
  }

  const response = await fetch("/api/cart/summary", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });

  if (!response.ok) {
    throw new Error(`The cart summary API answered ${response.status}.`);
  }

  return (await response.json()) as CartSummary;
}

/**
 * Starts POST /api/cart/summary once for the given key so the next matching
 * fetchCartSummary call reuses the in-flight promise instead of waiting for effects.
 */
export function prefetchCartSummary({
  language,
  currency,
  items,
  discountCode,
}: PrefetchCartSummaryParams): void {
  if (items.length === 0) {
    return;
  }

  const now = Date.now();
  pruneExpiredPrefetches(now);

  const key = buildCartSummaryKey({ language, currency, items, discountCode });
  abortOtherPrefetches(key);

  if (prefetchedSummaries.has(key)) {
    return;
  }

  const controller = new AbortController();
  const promise = requestCartSummary({
    language,
    currency,
    items,
    discountCode,
    signal: controller.signal,
  });
  // Swallow unconsumed or post-abort rejections so they never surface as unhandled rejections.
  promise.catch(() => {});

  prefetchedSummaries.set(key, { promise, controller, createdAt: now });
}

/** Sends only product ids, quantities, and an optional discount code; prices and totals always come from the server. */
export function fetchCartSummary({
  language,
  currency,
  items,
  discountCode,
  signal,
}: FetchCartSummaryParams): Promise<CartSummary> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError());
  }

  const now = Date.now();
  pruneExpiredPrefetches(now);

  const key = buildCartSummaryKey({ language, currency, items, discountCode });
  abortOtherPrefetches(key);

  const prefetched = prefetchedSummaries.get(key);
  if (prefetched) {
    prefetchedSummaries.delete(key);
    return withAbortSignal(prefetched.promise, prefetched.controller, signal);
  }

  return requestCartSummary({
    language,
    currency,
    items,
    discountCode,
    signal,
  });
}

export function resetCartSummaryPrefetchForTests(): void {
  const entries = [...prefetchedSummaries.values()];
  prefetchedSummaries.clear();
  for (const entry of entries) {
    entry.controller.abort();
  }
}
