import { describe, expect, it } from "vitest";

import type { CatalogProduct } from "@/lib/catalog/types";

import {
  buildFeaturedCategoryCards,
  buildFeaturedTabs,
  buildProductCategoryMap,
  resolveFeaturedSelection,
  selectFillerCategories,
  type FeaturedCategoryCard,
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
        onSalePromo: "Reduced prices.",
        bestSellersPromo: "Ordered frequently.",
        newestPromo: "Recently added.",
      },
    });

    expect(tabs.map((tab) => tab.key)).toEqual(["newest"]);
    expect(tabs[0]?.defaultSeeAllHref).toBe("/en/search?sort=newest");
    expect(tabs[0]?.promoText).toBe("Recently added.");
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
        onSalePromo: "Thiết bị đang giảm giá.",
        bestSellersPromo: "Thiết bị bán chạy.",
        newestPromo: "Thiết bị mới cập nhật.",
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

    expect(onSaleTab.promoText).toBe("Thiết bị đang giảm giá.");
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

describe("buildFeaturedCategoryCards", () => {
  it("builds discovery cards with cutouts, newest product photos, or null fallback and omits empty categories", () => {
    const cards = buildFeaturedCategoryCards({
      locale: "en",
      categories: [
        {
          id: 1,
          name: "Thermal printers",
          slug: "thermal-printers",
          viSlug: "may-in-nhiet",
          enSlug: "thermal-printers",
          totalCount: 5,
          newestImageUrl: "/images/products/p1/1.webp",
        },
        {
          id: 2,
          name: "Handheld POS and PDA",
          slug: "handheld-pos-and-pda",
          viSlug: "may-pos-cam-tay-va-pda",
          enSlug: "handheld-pos-and-pda",
          totalCount: 1,
          newestImageUrl: "/images/products/pda/1.webp",
        },
        {
          id: 3,
          name: "Accessories",
          slug: "accessories",
          viSlug: "phu-kien",
          enSlug: "accessories",
          totalCount: 2,
          newestImageUrl: null,
        },
        {
          id: 4,
          name: "Empty category",
          slug: "empty",
          viSlug: "empty",
          enSlug: "empty",
          totalCount: 0,
          newestImageUrl: null,
        },
      ],
      countSingular: "{count} product",
      countPlural: "{count} products",
    });

    expect(cards).toHaveLength(3);
    expect(cards[0]).toMatchObject({
      id: 1,
      href: "/en/categories/thermal-printers",
      countLabel: "5 products",
      visual: { kind: "cutout", src: "/images/home/ocpp-80a.webp" },
    });
    expect(cards[1]).toMatchObject({
      id: 2,
      href: "/en/categories/handheld-pos-and-pda",
      countLabel: "1 product",
      visual: { kind: "product", src: "/images/products/pda/1.webp" },
    });
    expect(cards[2]).toMatchObject({
      id: 3,
      href: "/en/categories/accessories",
      countLabel: "2 products",
      visual: null,
    });
  });
});

describe("selectFillerCategories", () => {
  function categoryCard(id: number, totalCount = 3): FeaturedCategoryCard {
    return {
      id,
      name: `Category ${id}`,
      slug: `category-${id}`,
      enSlug: `category-${id}`,
      href: `/vi/categories/category-${id}`,
      totalCount,
      countLabel: `${totalCount} sản phẩm`,
      visual: null,
    };
  }

  it("returns no fillers when the tab already fills all target slots", () => {
    const fillers = selectFillerCategories({
      productCount: 4,
      categories: [categoryCard(1), categoryCard(2), categoryCard(3)],
      targetSlots: 4,
    });

    expect(fillers).toEqual([]);
  });

  it("fills empty slots preferring categories not yet represented by the visible products", () => {
    const fillers = selectFillerCategories({
      productCount: 1,
      categories: [
        categoryCard(1),
        categoryCard(2),
        categoryCard(3),
        categoryCard(4),
      ],
      targetSlots: 4,
      representedCategoryIds: new Set([1]),
    });

    expect(fillers.map((category) => category.id)).toEqual([2, 3, 4]);
  });

  it("falls back to represented categories when unrepresented ones are fewer than needed", () => {
    const fillers = selectFillerCategories({
      productCount: 1,
      categories: [categoryCard(1), categoryCard(2), categoryCard(3)],
      targetSlots: 4,
      representedCategoryIds: new Set([1]),
    });

    expect(fillers.map((category) => category.id)).toEqual([2, 3, 1]);
  });

  it("excludes the actively filtered category, empty categories, and duplicate ids", () => {
    const fillers = selectFillerCategories({
      productCount: 1,
      categories: [
        categoryCard(1),
        categoryCard(2),
        categoryCard(2),
        categoryCard(3, 0),
        categoryCard(4),
      ],
      targetSlots: 4,
      excludedCategoryId: 1,
    });

    expect(fillers.map((category) => category.id)).toEqual([2, 4]);
  });
});
