import { describe, expect, it } from "vitest";

import {
  buildHomeProductsQuery,
  buildIndustrySearchHref,
  formatProductCount,
  getCategoryRowItemVisibility,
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

describe("getCategoryRowItemVisibility", () => {
  it("keeps the first three cards visible at all breakpoints", () => {
    expect(getCategoryRowItemVisibility(0)).toBe("grid");
    expect(getCategoryRowItemVisibility(1)).toBe("grid");
    expect(getCategoryRowItemVisibility(2)).toBe("grid");
  });

  it("hides the fourth card only at sm and shows the fifth only from xl", () => {
    expect(getCategoryRowItemVisibility(3)).toBe("grid sm:hidden lg:grid");
    expect(getCategoryRowItemVisibility(4)).toBe("hidden xl:grid");
  });
});
