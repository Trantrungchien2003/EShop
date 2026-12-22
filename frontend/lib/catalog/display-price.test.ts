import { describe, expect, it } from "vitest";

import { getDisplayPrice, getProductStatusKind } from "./display-price";

describe("getDisplayPrice", () => {
  const base = {
    isQuoteOnly: false,
    priceVnd: 1_590_000,
    priceUsd: 64,
    sale: null,
  };

  it("returns quote for quote-only products or missing prices", () => {
    expect(getDisplayPrice({ ...base, isQuoteOnly: true }, "VND")).toEqual({
      kind: "quote",
    });
    expect(getDisplayPrice({ ...base, priceUsd: null }, "USD")).toEqual({
      kind: "quote",
    });
  });

  it("returns sale details only when the sale price is strictly lower", () => {
    const sale = {
      percent: 15,
      endAt: "2027-03-01T00:00:00Z",
      priceVnd: 1_352_000,
      priceUsd: 54.4,
    };
    expect(getDisplayPrice({ ...base, sale }, "VND")).toEqual({
      kind: "sale",
      price: 1_352_000,
      original: 1_590_000,
      percent: 15,
    });
    expect(
      getDisplayPrice({ ...base, sale: { ...sale, priceUsd: 64 } }, "USD"),
    ).toEqual({
      kind: "regular",
      price: 64,
    });
  });
});

describe("getProductStatusKind", () => {
  const base = {
    isQuoteOnly: false,
    priceVnd: 1_290_000,
    priceUsd: 52,
  };

  it("returns null for normal fixed-price products", () => {
    expect(getProductStatusKind(base, "VND")).toBeNull();
    expect(getProductStatusKind({ ...base, inStock: true }, "USD")).toBeNull();
  });

  it("returns quoteOnly for quote-only items or items missing currency price", () => {
    expect(getProductStatusKind({ ...base, isQuoteOnly: true }, "VND")).toBe(
      "quoteOnly",
    );
    expect(getProductStatusKind({ ...base, priceUsd: null }, "USD")).toBe(
      "quoteOnly",
    );
  });

  it("returns outOfStock when inStock is explicitly false", () => {
    expect(getProductStatusKind({ ...base, inStock: false }, "VND")).toBe(
      "outOfStock",
    );
    expect(
      getProductStatusKind(
        { ...base, isQuoteOnly: true, inStock: false },
        "VND",
      ),
    ).toBe("outOfStock");
  });
});
