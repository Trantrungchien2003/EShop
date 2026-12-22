import { afterEach, describe, expect, it, vi } from "vitest";

import {
  addManyToCart,
  addToCart,
  CART_STORAGE_KEY,
  clampCartQuantity,
  clearCart,
  getCartItemCount,
  getCartServerSnapshot,
  getCartSnapshot,
  MAX_CART_ITEMS,
  MAX_CART_QUANTITY,
  parseQuantityInput,
  readCart,
  removeCartItems,
  removeFromCart,
  setCartQuantity,
  stepQuantity,
  subscribeCart,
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

function createFakeWindow(initial: Record<string, string> = {}) {
  const storage = createFakeStorage(initial);
  const listeners = new Set<(event: StorageEvent) => void>();

  const fakeWindow = {
    localStorage: storage,
    addEventListener(type: string, listener: (event: StorageEvent) => void) {
      if (type === "storage") listeners.add(listener);
    },
    removeEventListener(type: string, listener: (event: StorageEvent) => void) {
      if (type === "storage") listeners.delete(listener);
    },
    dispatchStorage(key: string | null) {
      const event = { key } as StorageEvent;
      for (const listener of listeners) {
        listener(event);
      }
    },
    listenerCount() {
      return listeners.size;
    },
  };

  return { storage, fakeWindow };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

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

  it("parses, steps, and sums cart quantities", () => {
    expect(parseQuantityInput("")).toBe(1);
    expect(parseQuantityInput("07")).toBe(7);
    expect(parseQuantityInput("120")).toBe(99);
    expect(stepQuantity(1, -1)).toBe(1);
    expect(stepQuantity(4, 1)).toBe(5);
    expect(
      getCartItemCount([
        { productId: 1, quantity: 3 },
        { productId: 2, quantity: 5 },
      ]),
    ).toBe(8);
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

describe("addManyToCart", () => {
  it("adds new products and raises existing ones in one write", () => {
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify([{ productId: 1, quantity: 98 }]),
    });

    const result = addManyToCart(
      [
        { productId: 1, quantity: 5 },
        { productId: 2, quantity: 3 },
        { productId: 0, quantity: 1 },
      ],
      storage,
    );

    expect(result).toEqual({
      ok: true,
      items: [
        { productId: 1, quantity: MAX_CART_QUANTITY },
        { productId: 2, quantity: 3 },
      ],
    });
    expect(readCart(storage)).toEqual(result.ok ? result.items : []);
  });

  it("adds nothing when the products do not all fit", () => {
    const full = Array.from({ length: MAX_CART_ITEMS - 1 }, (_, index) => ({
      productId: index + 1,
      quantity: 1,
    }));
    const raw = JSON.stringify(full);
    const storage = createFakeStorage({ [CART_STORAGE_KEY]: raw });

    const result = addManyToCart(
      [
        { productId: 1000, quantity: 1 },
        { productId: 1001, quantity: 1 },
      ],
      storage,
    );

    expect(result).toEqual({ ok: false, error: "cartFull" });
    expect(storage.data.get(CART_STORAGE_KEY)).toBe(raw);
  });

  it("reports storage that cannot be written", () => {
    expect(addManyToCart([{ productId: 1, quantity: 1 }], null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
  });
});

describe("setCartQuantity", () => {
  it("updates an existing product's quantity in place and clamps to 1..99", () => {
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify([
        { productId: 10, quantity: 2 },
        { productId: 20, quantity: 4 },
      ]),
    });

    expect(setCartQuantity(10, 7, storage)).toEqual({
      ok: true,
      items: [
        { productId: 10, quantity: 7 },
        { productId: 20, quantity: 4 },
      ],
    });

    expect(setCartQuantity(20, 250, storage)).toEqual({
      ok: true,
      items: [
        { productId: 10, quantity: 7 },
        { productId: 20, quantity: MAX_CART_QUANTITY },
      ],
    });

    expect(setCartQuantity(10, 0, storage)).toEqual({
      ok: true,
      items: [
        { productId: 10, quantity: 1 },
        { productId: 20, quantity: MAX_CART_QUANTITY },
      ],
    });
  });

  it("leaves the cart unchanged when the product is not in the cart", () => {
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify([{ productId: 10, quantity: 2 }]),
    });

    expect(setCartQuantity(99, 5, storage)).toEqual({
      ok: true,
      items: [{ productId: 10, quantity: 2 }],
    });
  });

  it("tolerates missing or failing storage", () => {
    expect(setCartQuantity(1, 3, null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });

    const throwingSet: StorageLike = {
      getItem() {
        return JSON.stringify([{ productId: 1, quantity: 1 }]);
      },
      setItem() {
        throw new Error("QuotaExceededError");
      },
    };
    expect(setCartQuantity(1, 3, throwingSet)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
  });
});

describe("removeFromCart", () => {
  it("removes the matching product and preserves the order of remaining items", () => {
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify([
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 3 },
        { productId: 3, quantity: 1 },
      ]),
    });

    expect(removeFromCart(2, storage)).toEqual({
      ok: true,
      items: [
        { productId: 1, quantity: 2 },
        { productId: 3, quantity: 1 },
      ],
    });
    expect(storage.data.get(CART_STORAGE_KEY)).toBe(
      JSON.stringify([
        { productId: 1, quantity: 2 },
        { productId: 3, quantity: 1 },
      ]),
    );

    expect(removeFromCart(1, storage)).toEqual({
      ok: true,
      items: [{ productId: 3, quantity: 1 }],
    });
    expect(removeFromCart(3, storage)).toEqual({ ok: true, items: [] });
  });

  it("tolerates missing or failing storage", () => {
    expect(removeFromCart(1, null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });

    const throwingGet: StorageLike = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {},
    };
    expect(removeFromCart(1, throwingGet)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
  });
});

describe("removeCartItems and clearCart", () => {
  it("removes only the specified ordered products and keeps other items", () => {
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify([
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 3 },
        { productId: 3, quantity: 1 },
      ]),
    });

    expect(removeCartItems([1, 3], storage)).toEqual({
      ok: true,
      items: [{ productId: 2, quantity: 3 }],
    });
    expect(readCart(storage)).toEqual([{ productId: 2, quantity: 3 }]);
  });

  it("clears the cart and tolerates missing or failing storage", () => {
    const storage = createFakeStorage({
      [CART_STORAGE_KEY]: JSON.stringify([
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 1 },
      ]),
    });

    expect(clearCart(storage)).toEqual({ ok: true, items: [] });
    expect(readCart(storage)).toEqual([]);

    expect(removeCartItems([1], null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
    expect(clearCart(null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });

    const failingSet: StorageLike = {
      getItem() {
        return JSON.stringify([{ productId: 1, quantity: 1 }]);
      },
      setItem() {
        throw new Error("QuotaExceededError");
      },
    };
    expect(removeCartItems([1], failingSet)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
    expect(clearCart(failingSet)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
  });

  it("notifies subscribers when removeCartItems or clearCart writes to default storage", () => {
    const { fakeWindow } = createFakeWindow({
      [CART_STORAGE_KEY]: JSON.stringify([
        { productId: 1, quantity: 2 },
        { productId: 2, quantity: 3 },
      ]),
    });
    vi.stubGlobal("window", fakeWindow);

    const listener = vi.fn();
    const unsubscribe = subscribeCart(listener);

    removeCartItems([1]);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getCartSnapshot()).toEqual([{ productId: 2, quantity: 3 }]);

    clearCart();
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getCartSnapshot()).toEqual([]);

    unsubscribe();
  });
});

describe("snapshots and subscription", () => {
  it("returns a stable empty server snapshot", () => {
    const first = getCartServerSnapshot();
    const second = getCartServerSnapshot();

    expect(first).toEqual([]);
    expect(first).toBe(second);
  });

  it("caches client snapshots until storage changes", () => {
    const { storage, fakeWindow } = createFakeWindow({
      [CART_STORAGE_KEY]: JSON.stringify([{ productId: 5, quantity: 2 }]),
    });
    vi.stubGlobal("window", fakeWindow);

    const first = getCartSnapshot();
    const second = getCartSnapshot();
    expect(first).toEqual([{ productId: 5, quantity: 2 }]);
    expect(first).toBe(second);

    storage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([{ productId: 5, quantity: 4 }]),
    );
    const third = getCartSnapshot();
    expect(third).toEqual([{ productId: 5, quantity: 4 }]);
    expect(third).not.toBe(first);
    expect(getCartSnapshot()).toBe(third);
  });

  it("notifies subscribers after same-tab writes and cross-tab storage events", () => {
    const { storage, fakeWindow } = createFakeWindow();
    vi.stubGlobal("window", fakeWindow);

    const listener = vi.fn();
    const unsubscribe = subscribeCart(listener);
    expect(fakeWindow.listenerCount()).toBe(1);

    addToCart(1, 2);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(getCartSnapshot()).toEqual([{ productId: 1, quantity: 2 }]);

    setCartQuantity(1, 5);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getCartSnapshot()).toEqual([{ productId: 1, quantity: 5 }]);

    removeFromCart(1);
    expect(listener).toHaveBeenCalledTimes(3);
    expect(getCartSnapshot()).toEqual([]);

    // Cross-tab update for our key notifies subscribers.
    storage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([{ productId: 9, quantity: 3 }]),
    );
    fakeWindow.dispatchStorage(CART_STORAGE_KEY);
    expect(listener).toHaveBeenCalledTimes(4);
    expect(getCartSnapshot()).toEqual([{ productId: 9, quantity: 3 }]);

    // Storage clear (key === null) also notifies subscribers.
    storage.data.clear();
    fakeWindow.dispatchStorage(null);
    expect(listener).toHaveBeenCalledTimes(5);
    expect(getCartSnapshot()).toEqual([]);

    // Unrelated storage key is ignored.
    fakeWindow.dispatchStorage("other-key");
    expect(listener).toHaveBeenCalledTimes(5);

    unsubscribe();
    expect(fakeWindow.listenerCount()).toBe(0);

    addToCart(2, 1);
    expect(listener).toHaveBeenCalledTimes(5);
  });
});
