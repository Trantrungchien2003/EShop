import { describe, expect, it } from "vitest";

import {
  addToCart,
  CART_STORAGE_KEY,
  clampCartQuantity,
  MAX_CART_ITEMS,
  MAX_CART_QUANTITY,
  readCart,
  type StorageLike,
} from "./cart-storage";

function createFakeStorage(
  initial: Record<string, string> = {},
): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
  };
}

describe("clampCartQuantity", () => {
  it("clamps quantities to 1..99 and handles non-finite or decimal values", () => {
    expect(clampCartQuantity(0)).toBe(1);
    expect(clampCartQuantity(-5)).toBe(1);
    expect(clampCartQuantity(1)).toBe(1);
    expect(clampCartQuantity(12.9)).toBe(12);
    expect(clampCartQuantity(99)).toBe(99);
    expect(clampCartQuantity(150)).toBe(99);
    expect(clampCartQuantity(Number.NaN)).toBe(1);
    expect(clampCartQuantity(Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe("readCart", () => {
  it("returns an empty array when storage is empty or unavailable", () => {
    expect(readCart(createFakeStorage())).toEqual([]);
    expect(readCart(null)).toEqual([]);

    const blocked: StorageLike = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      },
    };
    expect(readCart(blocked)).toEqual([]);
  });

  it("ignores broken JSON and non-array payloads", () => {
    expect(readCart(createFakeStorage({ [CART_STORAGE_KEY]: "{bad" }))).toEqual(
      [],
    );
    expect(
      readCart(createFakeStorage({ [CART_STORAGE_KEY]: '{"productId":1}' })),
    ).toEqual([]);
    expect(readCart(createFakeStorage({ [CART_STORAGE_KEY]: "42" }))).toEqual(
      [],
    );
    expect(readCart(createFakeStorage({ [CART_STORAGE_KEY]: "null" }))).toEqual(
      [],
    );
  });

  it("ignores invalid entries, strips foreign fields, merges duplicates and caps limits", () => {
    const raw = JSON.stringify([
      null,
      "bad",
      [],
      { productId: 0, quantity: 1 },
      { productId: -3, quantity: 2 },
      { productId: 1.5, quantity: 2 },
      { productId: "2", quantity: 2 },
      { productId: 3, quantity: 0 },
      { productId: 4, quantity: -1 },
      { productId: 5, quantity: 2.5 },
      { productId: 6, quantity: "3" },
      {
        productId: 10,
        quantity: 2,
        name: "Should be dropped",
        priceVnd: 1290000,
      },
      { productId: 10, quantity: 3, extra: true },
      { productId: 11, quantity: 500 },
    ]);

    expect(readCart(createFakeStorage({ [CART_STORAGE_KEY]: raw }))).toEqual([
      { productId: 10, quantity: 5 },
      { productId: 11, quantity: MAX_CART_QUANTITY },
    ]);
  });

  it("caps stored items at 50 distinct products", () => {
    const oversized = Array.from({ length: 60 }, (_, index) => ({
      productId: index + 1,
      quantity: 1,
    }));
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify(oversized),
    });

    const items = readCart(storage);
    expect(items).toHaveLength(MAX_CART_ITEMS);
    expect(items[0]).toEqual({ productId: 1, quantity: 1 });
    expect(items[49]).toEqual({ productId: 50, quantity: 1 });
  });
});

describe("addToCart", () => {
  it("stores only productId and quantity under eshop-cart", () => {
    const storage = createFakeStorage();

    const result = addToCart(42, 3, storage);

    expect(result).toEqual({
      ok: true,
      items: [{ productId: 42, quantity: 3 }],
    });
    expect(storage.data.get(CART_STORAGE_KEY)).toBe(
      JSON.stringify([{ productId: 42, quantity: 3 }]),
    );
  });

  it("adds quantities for an existing product up to 99", () => {
    const storage = createFakeStorage();

    expect(addToCart(7, 40, storage)).toEqual({
      ok: true,
      items: [{ productId: 7, quantity: 40 }],
    });
    expect(addToCart(7, 80, storage)).toEqual({
      ok: true,
      items: [{ productId: 7, quantity: MAX_CART_QUANTITY }],
    });
  });

  it("refuses a 51st distinct product while still updating existing products", () => {
    const storage = createFakeStorage();
    for (let id = 1; id <= MAX_CART_ITEMS; id++) {
      expect(addToCart(id, 1, storage).ok).toBe(true);
    }

    expect(addToCart(51, 1, storage)).toEqual({ ok: false, error: "cartFull" });
    expect(readCart(storage)).toHaveLength(MAX_CART_ITEMS);

    const updatedExisting = addToCart(25, 4, storage);
    expect(updatedExisting.ok).toBe(true);
    expect(readCart(storage).find((item) => item.productId === 25)).toEqual({
      productId: 25,
      quantity: 5,
    });
  });

  it("cleans broken or foreign stored data when adding", () => {
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify([
        { productId: 1, quantity: 2, price: 999, name: "Foreign" },
        { productId: "broken", quantity: 1 },
      ]),
    });

    const result = addToCart(2, 1, storage);
    expect(result).toEqual({
      ok: true,
      items: [
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 1 },
      ],
    });
    expect(storage.data.get(CART_STORAGE_KEY)).toBe(
      JSON.stringify([
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 1 },
      ]),
    );
  });

  it("returns storageUnavailable instead of crashing when storage fails or is missing", () => {
    expect(addToCart(1, 1, null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });

    const throwingGet: StorageLike = {
      getItem() {
        throw new Error("Private mode");
      },
      setItem() {},
    };
    expect(addToCart(1, 1, throwingGet)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });

    const quotaExceeded: StorageLike = {
      getItem() {
        return null;
      },
      setItem() {
        throw new Error("QuotaExceededError");
      },
    };
    expect(addToCart(1, 1, quotaExceeded)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
  });
});
