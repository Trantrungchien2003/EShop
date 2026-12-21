import type { CartItem } from "@/lib/cart/cart-storage";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export type CartItemStatus =
  "available" | "notEnoughStock" | "outOfStock" | "quoteOnly" | "unavailable";

export type CartSummaryItem = {
  productId: number;
  product: CatalogProduct | null;
  quantity: number;
  status: CartItemStatus;
  maxQuantity: number | null;
  unitPrice: number | null;
  originalUnitPrice: number | null;
  lineTotal: number | null;
  lineSavings: number | null;
};

export type CartSummary = {
  currency: "vnd" | "usd";
  items: CartSummaryItem[];
  subtotal: number;
  savings: number;
  total: number;
  canCheckOut: boolean;
};

export type FetchCartSummaryParams = {
  language: Locale;
  currency: Currency;
  items: readonly CartItem[];
  signal?: AbortSignal;
};

/** Sends only product ids and quantities to the API; prices and totals always come from the server. */
export async function fetchCartSummary({
  language,
  currency,
  items,
  signal,
}: FetchCartSummaryParams): Promise<CartSummary> {
  const response = await fetch("/api/cart/summary", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      language,
      currency: currency.toLowerCase(),
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`The cart summary API answered ${response.status}.`);
  }

  return (await response.json()) as CartSummary;
}
