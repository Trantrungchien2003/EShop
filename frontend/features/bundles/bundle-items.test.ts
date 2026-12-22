import { describe, expect, it } from "vitest";

import { MAX_CART_ITEMS } from "@/lib/cart/cart-storage";

import {
  readBundleItems,
  removeBundleItem,
  setBundleQuantity,
  writeBundleItems,
} from "./bundle-items";

describe("readBundleItems", () => {
  it("reads products and quantities", () => {
    expect(readBundleItems("12x1.15x2")).toEqual([
      { productId: 12, quantity: 1 },
      { productId: 15, quantity: 2 },
    ]);
  });

  it("ignores broken and repeated entries and clamps quantities", () => {
    expect(readBundleItems("12x1.abc.0x2.15x0.12x5.7x99.-3x1..9x")).toEqual([
      { productId: 12, quantity: 1 },
      { productId: 15, quantity: 1 },
      { productId: 7, quantity: 99 },
    ]);
  });

  it("returns nothing for a missing, empty or repeated parameter", () => {
    expect(readBundleItems(undefined)).toEqual([]);
    expect(readBundleItems(null)).toEqual([]);
    expect(readBundleItems("")).toEqual([]);
    expect(readBundleItems(["1x1", "2x1"])).toEqual([]);
  });

  it("keeps at most the products a cart can hold", () => {
    const value = Array.from(
      { length: 60 },
      (_, index) => `${index + 1}x1`,
    ).join(".");
    expect(readBundleItems(value)).toHaveLength(MAX_CART_ITEMS);
  });
});

describe("writeBundleItems", () => {
  it("writes what readBundleItems reads", () => {
    const items = [
      { productId: 3, quantity: 4 },
      { productId: 21, quantity: 1 },
    ];
    expect(writeBundleItems(items)).toBe("3x4.21x1");
    expect(readBundleItems(writeBundleItems(items))).toEqual(items);
    expect(writeBundleItems([])).toBe("");
  });
});

describe("setBundleQuantity and removeBundleItem", () => {
  it("adds, changes and removes products", () => {
    const added = setBundleQuantity([], 5, 2);
    expect(added).toEqual([{ productId: 5, quantity: 2 }]);

    const changed = setBundleQuantity(added, 5, 150);
    expect(changed).toEqual([{ productId: 5, quantity: 99 }]);

    expect(removeBundleItem(changed, 5)).toEqual([]);
  });
});
