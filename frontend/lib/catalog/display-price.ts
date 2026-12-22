import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";

export type DisplayPrice =
  | { kind: "quote" }
  | { kind: "regular"; price: number }
  | { kind: "sale"; price: number; original: number; percent: number };

export type ProductStatusKind = "outOfStock" | "quoteOnly" | null;

/** Computes the customer-facing price state for a product in the active currency. */
export function getDisplayPrice(
  product: Pick<
    CatalogProduct,
    "isQuoteOnly" | "priceVnd" | "priceUsd" | "sale"
  >,
  currency: Currency,
): DisplayPrice {
  const original = currency === "VND" ? product.priceVnd : product.priceUsd;
  if (product.isQuoteOnly || original === null) return { kind: "quote" };

  const sale = product.sale;
  const salePrice = sale
    ? currency === "VND"
      ? sale.priceVnd
      : sale.priceUsd
    : null;
  if (sale && salePrice !== null && salePrice < original) {
    return { kind: "sale", price: salePrice, original, percent: sale.percent };
  }
  return { kind: "regular", price: original };
}

/** Determines the optional top-right status pill on a product card. */
export function getProductStatusKind(
  product: Pick<
    CatalogProduct,
    "isQuoteOnly" | "inStock" | "priceVnd" | "priceUsd"
  >,
  currency: Currency,
): ProductStatusKind {
  if (product.inStock === false) return "outOfStock";
  const original = currency === "VND" ? product.priceVnd : product.priceUsd;
  if (product.isQuoteOnly || original === null) return "quoteOnly";
  return null;
}
