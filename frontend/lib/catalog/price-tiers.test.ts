import { expect, it } from "vitest";

import { tiersForCurrency, type PriceTier } from "./price-tiers";

it("lists only the delivery currency without converting a missing tier", () => {
  const tiers: PriceTier[] = [
    { currencyCode: "vnd", minQuantity: 3, price: 95000 },
    { currencyCode: "usd", minQuantity: 5, price: 3.25 },
  ];
  expect(tiersForCurrency(tiers, "USD")).toEqual([tiers[1]]);
  expect(tiersForCurrency(tiers.slice(1), "VND")).toEqual([]);
});
