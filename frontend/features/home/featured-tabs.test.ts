import { describe, expect, it } from "vitest";

import type { CatalogProduct } from "@/lib/catalog/types";

import {
  buildFeaturedTabs,
  buildProductCategoryMap,
  resolveFeaturedSelection,
} from "./featured-tabs";

function product(id: number): CatalogProduct {
  return {
    id,
    sku: `SKU-${id}`,
    name: `Product ${id}`,
    slug: `product-${id}`,
    imageUrl: null,
    priceVnd: 1_000_000,
    priceUsd: 40,
    isQuoteOnly: false,
    sale: null,
  };
}

const CATEGORIES = [
  {
    id: 1,
    name: "Thermal printers",
    slug: "thermal-printers",
    products: [product(101), product(102)],
  },
  {
    id: 2,
    name: "Barcode scanners",
    slug: "barcode-scanners",
    products: [product(201)],
  },
];

describe("buildProductCategoryMap", () => {
  it("maps product ids to their first matching category", () => {
    const map = buildProductCategoryMap(CATEGORIES);
    expect(map.get(101)).toBe(1);
    expect(map.get(201)).toBe(2);
    expect(map.get(999)).toBeUndefined();
  });
});

describe("buildFeaturedTabs and resolveFeaturedSelection", () => {
  it("hides the on-sale and best-sellers tabs when those lists are empty", () => {
    const tabs = buildFeaturedTabs({
      locale: "en",
      onSaleProducts: [],
      bestSellers: [],
      newestProducts: [product(101), product(201)],
      categories: CATEGORIES,
      labels: {
        onSale: "On sale",
        bestSellers: "Best sellers",
        newest: "New arrivals",
      },
    });

    expect(tabs.map((tab) => tab.key)).toEqual(["newest"]);
    expect(tabs[0]?.defaultSeeAllHref).toBe("/en/search?sort=newest");
  });

  it("includes all three tabs when populated and narrows products by category chip", () => {
    const tabs = buildFeaturedTabs({
      locale: "vi",
      onSaleProducts: [product(101)],
      bestSellers: [product(101), product(201)],
      newestProducts: [product(201), product(102)],
      categories: CATEGORIES,
      labels: {
        onSale: "Đang giảm giá",
        bestSellers: "Bán chạy",
        newest: "Hàng mới về",
      },
    });

    expect(tabs.map((tab) => tab.key)).toEqual([
      "onSale",
      "bestSellers",
      "newest",
    ]);

    const [onSaleTab, bestSellersTab] = tabs;
    expect(onSaleTab).toBeDefined();
    expect(bestSellersTab).toBeDefined();
    if (!onSaleTab || !bestSellersTab) return;

    expect(onSaleTab.availableCategories).toEqual([
      { id: 1, name: "Thermal printers", slug: "thermal-printers" },
    ]);
    expect(resolveFeaturedSelection(onSaleTab, null, "vi")).toEqual({
      products: [product(101)],
      seeAllHref: "/vi/on-sale",
    });

    expect(resolveFeaturedSelection(bestSellersTab, 2, "vi")).toEqual({
      products: [product(201)],
      seeAllHref: "/vi/categories/barcode-scanners",
    });

    // Unknown category falls back cleanly to all items of the active tab.
    expect(resolveFeaturedSelection(bestSellersTab, 999, "vi")).toEqual({
      products: [product(101), product(201)],
      seeAllHref: "/vi/search?sort=newest",
    });
  });
});
