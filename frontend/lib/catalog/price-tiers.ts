import type { Currency } from "@/lib/format-price";

export type PriceTier = {
  currencyCode: "vnd" | "usd";
  minQuantity: number;
  price: number;
};

export function tiersForCurrency(tiers: PriceTier[], currency: Currency) {
  return tiers.filter((tier) => tier.currencyCode === currency.toLowerCase());
}
