import type { Product } from "./types";

export function resellerInputs(prices: Product["resellerPrices"]) {
  return ([1, 2, 3] as const).flatMap((level) =>
    (["vnd", "usd"] as const).map((currencyCode) => {
      const current = prices.find(
        (price) => price.level === level && price.currencyCode === currencyCode,
      );
      return {
        level,
        currencyCode,
        price: current ? String(current.price) : "",
      };
    }),
  );
}

export function filledPrices(
  inputs: ReturnType<typeof resellerInputs>,
): Product["resellerPrices"] {
  return inputs
    .filter((input) => input.price.trim() !== "")
    .map((input) => ({ ...input, price: Number(input.price) }));
}
