import { describe, expect, it } from "vitest";

import {
  buildBestSellersQuery,
  buildHomeProductsQuery,
  buildIndustrySearchHref,
  formatProductCount,
  getCountdownParts,
  getDisplayPrice,
  getEarliestSaleEnd,
  getHighestSalePercent,
  HOME_BEST_SELLERS_COUNT,
  HOME_CATEGORY_PAGE_SIZE,
  HOME_ON_SALE_PAGE_SIZE,
} from "./home-helpers";

describe("buildHomeProductsQuery", () => {
  it("builds a category query with lowercase currency and page 1", () => {
    expect(
      buildHomeProductsQuery({
        language: "vi",
        categoryId: 3,
        currency: "VND",
        pageSize: HOME_CATEGORY_PAGE_SIZE,
      }),
    ).toBe("?language=vi&categoryId=3&currency=vnd&page=1&pageSize=5");
  });

  it("builds an on-sale query", () => {
    expect(
      buildHomeProductsQuery({
        language: "en",
        onSale: true,
        currency: "USD",
        pageSize: HOME_ON_SALE_PAGE_SIZE,
      }),
    ).toBe("?language=en&onSale=true&currency=usd&page=1&pageSize=4");
  });
});

describe("buildBestSellersQuery", () => {
  it("builds a best-sellers query with default and explicit counts", () => {
    expect(buildBestSellersQuery("vi")).toBe(
      `?language=vi&count=${HOME_BEST_SELLERS_COUNT}`,
    );
    expect(buildBestSellersQuery("en", 6)).toBe("?language=en&count=6");
  });
});

describe("formatProductCount", () => {
  it("uses singular for 1 and plural for 0 or more than 1", () => {
    expect(formatProductCount(1, "{count} product", "{count} products")).toBe(
      "1 product",
    );
    expect(formatProductCount(0, "{count} product", "{count} products")).toBe(
      "0 products",
    );
    expect(formatProductCount(7, "{count} product", "{count} products")).toBe(
      "7 products",
    );
  });

  it("formats Vietnamese counts", () => {
    expect(formatProductCount(1, "{count} sản phẩm", "{count} sản phẩm")).toBe(
      "1 sản phẩm",
    );
    expect(formatProductCount(7, "{count} sản phẩm", "{count} sản phẩm")).toBe(
      "7 sản phẩm",
    );
  });
});

describe("buildIndustrySearchHref", () => {
  it("encodes search words for the target language", () => {
    expect(buildIndustrySearchHref("en", "receipt printer")).toBe(
      "/en/search?q=receipt+printer",
    );
    expect(buildIndustrySearchHref("vi", "máy in hóa đơn")).toBe(
      "/vi/search?q=m%C3%A1y+in+h%C3%B3a+%C4%91%C6%A1n",
    );
  });
});

describe("getDisplayPrice", () => {
  const base = {
    isQuoteOnly: false,
    priceVnd: 1_590_000,
    priceUsd: 64,
    sale: null,
  };

  it("asks for a quote for quote-only products", () => {
    expect(getDisplayPrice({ ...base, isQuoteOnly: true }, "VND")).toEqual({
      kind: "quote",
    });
  });

  it("asks for a quote when the currency has no price", () => {
    expect(getDisplayPrice({ ...base, priceUsd: null }, "USD")).toEqual({
      kind: "quote",
    });
  });

  it("shows the sale price in the region's currency", () => {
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
    expect(getDisplayPrice({ ...base, sale }, "USD")).toEqual({
      kind: "sale",
      price: 54.4,
      original: 64,
      percent: 15,
    });
  });

  it("keeps the regular price when the sale is not cheaper", () => {
    const sale = {
      percent: 1,
      endAt: "2027-03-01T00:00:00Z",
      priceVnd: 1_590_000,
      priceUsd: 64,
    };
    expect(getDisplayPrice({ ...base, sale }, "VND")).toEqual({
      kind: "regular",
      price: 1_590_000,
    });
  });
});

describe("getEarliestSaleEnd", () => {
  it("returns the first end among running sales", () => {
    const sale = (endAt: string) => ({
      sale: { percent: 10, endAt, priceVnd: 1, priceUsd: 1 },
    });
    expect(
      getEarliestSaleEnd([
        sale("2027-03-01T00:00:00Z"),
        { sale: null },
        sale("2027-01-15T10:00:00Z"),
      ]),
    ).toBe("2027-01-15T10:00:00Z");
  });

  it("returns null without sales", () => {
    expect(getEarliestSaleEnd([{ sale: null }])).toBeNull();
  });
});

describe("getHighestSalePercent", () => {
  it("returns the largest discount percentage across products on sale", () => {
    const sale = (percent: number) => ({
      sale: {
        percent,
        endAt: "2027-03-01T00:00:00Z",
        priceVnd: 1,
        priceUsd: 1,
      },
    });
    expect(
      getHighestSalePercent([sale(10), { sale: null }, sale(25), sale(15)]),
    ).toBe(25);
    expect(getHighestSalePercent([{ sale: null }])).toBe(0);
  });
});

describe("getCountdownParts", () => {
  it("splits the time left into days, hours, minutes and seconds", () => {
    const now = Date.parse("2027-01-01T00:00:00Z");
    expect(getCountdownParts("2027-01-03T04:05:06Z", now)).toEqual({
      days: 2,
      hours: 4,
      minutes: 5,
      seconds: 6,
    });
  });

  it("returns null once the sale has ended or the date is invalid", () => {
    const now = Date.parse("2027-01-01T00:00:00Z");
    expect(getCountdownParts("2026-12-31T23:59:59Z", now)).toBeNull();
    expect(getCountdownParts("2027-01-01T00:00:00Z", now)).toBeNull();
    expect(getCountdownParts("not a date", now)).toBeNull();
  });
});
