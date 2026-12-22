import "server-only";

import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { postToPublicApi } from "@/lib/api/public-api";
import type { CartSummary } from "@/lib/cart/cart-summary";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import { extractQuoteProduct } from "./lead-request";
import type { LeadProductSummary } from "./types";

/**
 * Resolves a single visible product by id through POST /api/cart/summary (quantity 1).
 * Works for quote-only and fixed-price products; returns null when unknown, hidden, or API fails.
 */
export const getQuoteProduct = cache(
  async (
    productId: number,
    locale: Locale,
    currency: Currency,
  ): Promise<LeadProductSummary | null> => {
    try {
      const summary = await postToPublicApi<CartSummary>("/api/cart/summary", {
        language: locale,
        currency: currency.toLowerCase(),
        items: [{ productId, quantity: 1 }],
      });
      return extractQuoteProduct(summary, productId);
    } catch (error) {
      // Next.js uses errors for its own signals, such as redirects and dynamic bailouts.
      unstable_rethrow(error);
      console.error(
        `The quote product (${productId}) could not be loaded.`,
        error,
      );
      return null;
    }
  },
);
