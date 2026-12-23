import { expect, it } from "vitest";
import { resellerInputs, filledPrices } from "./reseller-prices";
it("sends only filled prices in grid order", () => {
  const rows = resellerInputs([
    { level: 3, currencyCode: "usd", price: 12.35 },
  ]);
  expect(rows).toHaveLength(6);
  rows[2]!.price = "90000";
  expect(filledPrices(rows)).toEqual([
    { level: 2, currencyCode: "vnd", price: 90000 },
    { level: 3, currencyCode: "usd", price: 12.35 },
  ]);
});
