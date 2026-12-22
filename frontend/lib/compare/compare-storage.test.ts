import { afterEach, describe, expect, it, vi } from "vitest";

import {
  addToCompare,
  clearCompare,
  COMPARE_STORAGE_KEY,
  getCompareHref,
  getCompareServerSnapshot,
  getCompareSnapshot,
  MAX_COMPARE_ITEMS,
  readCompareIds,
  removeFromCompare,
  setCompareIds,
  subscribeCompare,
  type StorageLike,
} from "./compare-storage";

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

describe("readCompareIds", () => {
  it("returns an empty array when storage is missing, empty or blocked", () => {
    expect(readCompareIds(null)).toEqual([]);
    expect(readCompareIds(createFakeStorage())).toEqual([]);

    const blocked: StorageLike = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      },
    };
    expect(readCompareIds(blocked)).toEqual([]);
  });

  it("ignores broken JSON and non-array payloads", () => {
    expect(
      readCompareIds(createFakeStorage({ [COMPARE_STORAGE_KEY]: "{bad" })),
    ).toEqual([]);
    expect(
      readCompareIds(createFakeStorage({ [COMPARE_STORAGE_KEY]: '{"id":1}' })),
    ).toEqual([]);
    expect(
      readCompareIds(createFakeStorage({ [COMPARE_STORAGE_KEY]: "123" })),
    ).toEqual([]);
    expect(
      readCompareIds(createFakeStorage({ [COMPARE_STORAGE_KEY]: "null" })),
    ).toEqual([]);
  });

  it("drops invalid entries, duplicates and anything beyond 4 ids", () => {
    const raw = JSON.stringify([
      null,
      "12",
      0,
      -5,
      1.5,
      { id: 8 },
      12,
      15,
      12,
      3,
      9,
      20,
    ]);

    expect(
      readCompareIds(createFakeStorage({ [COMPARE_STORAGE_KEY]: raw })),
    ).toEqual([12, 15, 3, 9]);
  });
});

describe("addToCompare", () => {
  it("stores product ids in order, newest last, under eshop-compare", () => {
    const storage = createFakeStorage();

    expect(addToCompare(12, storage)).toEqual({ ok: true, ids: [12] });
    expect(addToCompare(15, storage)).toEqual({ ok: true, ids: [12, 15] });
    expect(addToCompare(3, storage)).toEqual({ ok: true, ids: [12, 15, 3] });
    expect(storage.data.get(COMPARE_STORAGE_KEY)).toBe(
      JSON.stringify([12, 15, 3]),
    );
  });

  it("refuses a 5th distinct product while allowing an already-added id", () => {
    const storage = createFakeStorage();
    for (let id = 1; id <= MAX_COMPARE_ITEMS; id++) {
      expect(addToCompare(id, storage).ok).toBe(true);
    }

    expect(addToCompare(5, storage)).toEqual({
      ok: false,
      error: "compareFull",
    });
    expect(addToCompare(2, storage)).toEqual({
      ok: true,
      ids: [1, 2, 3, 4],
    });
  });

  it("cleans broken stored data when adding and tolerates failing storage", () => {
    const storage = createFakeStorage({
      [COMPARE_STORAGE_KEY]: JSON.stringify(["bad", 7, 7, 0]),
    });

    expect(addToCompare(9, storage)).toEqual({ ok: true, ids: [7, 9] });
    expect(storage.data.get(COMPARE_STORAGE_KEY)).toBe(JSON.stringify([7, 9]));

    expect(addToCompare(1, null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
    expect(addToCompare(0, storage)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });

    const failingSet: StorageLike = {
      getItem() {
        return null;
      },
      setItem() {
        throw new Error("QuotaExceededError");
      },
    };
    expect(addToCompare(1, failingSet)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
  });
});

describe("removeFromCompare, setCompareIds and clearCompare", () => {
  it("removes matching ids while keeping the order of the rest", () => {
    const storage = createFakeStorage({
      [COMPARE_STORAGE_KEY]: JSON.stringify([12, 15, 3]),
    });

    expect(removeFromCompare(15, storage)).toEqual({
      ok: true,
      ids: [12, 3],
    });
    expect(readCompareIds(storage)).toEqual([12, 3]);
  });

  it("replaces and clears the stored list safely", () => {
    const storage = createFakeStorage();

    expect(setCompareIds([8, 4, 8, -1, 9, 10, 11], storage)).toEqual({
      ok: true,
      ids: [8, 4, 9, 10],
    });
    expect(clearCompare(storage)).toEqual({ ok: true, ids: [] });
    expect(readCompareIds(storage)).toEqual([]);

    expect(removeFromCompare(1, null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
    expect(clearCompare(null)).toEqual({
      ok: false,
      error: "storageUnavailable",
    });
  });
});

describe("getCompareHref", () => {
  it("builds compare URLs with clean dot-separated ids", () => {
    expect(getCompareHref("vi", [])).toBe("/vi/compare");
    expect(getCompareHref("vi", [12, 15, 3])).toBe("/vi/compare?ids=12.15.3");
    expect(getCompareHref("en", [12, 12, 0, 5, 6, 7, 8])).toBe(
      "/en/compare?ids=12.5.6.7",
    );
  });
});

describe("snapshots and subscription", () => {
  it("returns a stable empty server snapshot", () => {
    const first = getCompareServerSnapshot();
    const second = getCompareServerSnapshot();
    expect(first).toEqual([]);
    expect(first).toBe(second);
  });

  it("caches snapshots and notifies listeners across same-tab and cross-tab updates", () => {
    const { storage, fakeWindow } = createFakeWindow();
    vi.stubGlobal("window", fakeWindow);

    const listener = vi.fn();
    const unsubscribe = subscribeCompare(listener);
    expect(fakeWindow.listenerCount()).toBe(1);

    addToCompare(10);
    expect(listener).toHaveBeenCalledTimes(1);
    const snap1 = getCompareSnapshot();
    expect(snap1).toEqual([10]);
    expect(getCompareSnapshot()).toBe(snap1);

    removeFromCompare(10);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(getCompareSnapshot()).toEqual([]);

    storage.setItem(COMPARE_STORAGE_KEY, JSON.stringify([4, 8]));
    fakeWindow.dispatchStorage(COMPARE_STORAGE_KEY);
    expect(listener).toHaveBeenCalledTimes(3);
    expect(getCompareSnapshot()).toEqual([4, 8]);

    storage.data.clear();
    fakeWindow.dispatchStorage(null);
    expect(listener).toHaveBeenCalledTimes(4);
    expect(getCompareSnapshot()).toEqual([]);

    fakeWindow.dispatchStorage("unrelated-key");
    expect(listener).toHaveBeenCalledTimes(4);

    unsubscribe();
    expect(fakeWindow.listenerCount()).toBe(0);
  });
});
