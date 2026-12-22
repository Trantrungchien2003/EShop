import { describe, expect, it } from "vitest";

import {
  buildBestSellersQuery,
  buildHomeProductsQuery,
  buildIndustrySearchHref,
  formatProductCount,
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
