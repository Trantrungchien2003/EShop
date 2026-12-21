import type { CartItem } from "@/lib/cart/cart-storage";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import type { CartSummary } from "./types";

type FetchCartSummaryParams = {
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
