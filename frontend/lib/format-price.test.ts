import { describe, expect, it } from "vitest";

import { formatPrice, type Currency } from "./format-price";

const normalizeSpaces = (value: string) => value.replace(/\u00a0/g, " ");

describe("formatPrice", () => {
  it.each<[number, Currency, string]>([
    [1290000, "VND", "1.290.000 ₫"],
    [0, "VND", "0 ₫"],
    [52.5, "USD", "$52.50"],
    [1200, "USD", "$1,200.00"],
  ])("formats %s %s as %s", (amount, currency, expected) => {
    expect(normalizeSpaces(formatPrice(amount, currency))).toBe(expected);
  });
});
