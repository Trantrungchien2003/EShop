import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearWishlistError,
  ensureWishlistLoaded,
  getWishlistServerSnapshot,
  getWishlistSnapshot,
  resetWishlistStoreForTests,
  setWishlistSaved,
  subscribeWishlist,
  syncWishlistIds,
  toggleWishlist,
} from "./wishlist-store";

afterEach(() => {
  resetWishlistStoreForTests();
  vi.unstubAllGlobals();
});

describe("wishlist-store", () => {
  it("loads saved ids at most once per page load", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify([10, 20]), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    ensureWishlistLoaded();
    ensureWishlistLoaded();
    expect(getWishlistSnapshot().status).toBe("loading");

    await vi.waitFor(() => {
      expect(getWishlistSnapshot().status).toBe("ready");
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getWishlistSnapshot().ids).toEqual([10, 20]);
  });

  it("updates optimistically when saving and rolls back on 409 wishlistFull", async () => {
    syncWishlistIds([5]);

    let resolveFetch!: (value: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const listener = vi.fn();
    const unsubscribe = subscribeWishlist(listener);

    const pending = toggleWishlist(99);
    expect(getWishlistSnapshot().ids).toEqual([99, 5]);
    expect(getWishlistSnapshot().pendingIds).toEqual([99]);

    resolveFetch(
      new Response(JSON.stringify({ reason: "wishlistFull" }), {
        status: 409,
        headers: { "content-type": "application/json" },
      }),
    );

    const result = await pending;
    expect(result).toEqual({ ok: false, error: "wishlistFull" });
    expect(getWishlistSnapshot().ids).toEqual([5]);
    expect(getWishlistSnapshot().pendingIds).toEqual([]);
    expect(getWishlistSnapshot().lastError).toMatchObject({
      productId: 99,
      kind: "wishlistFull",
    });

    clearWishlistError(99);
    expect(getWishlistSnapshot().lastError).toBeNull();
    expect(listener).toHaveBeenCalled();

    unsubscribe();
  });

  it("restores removed product at its previous position when delete fails", async () => {
    syncWishlistIds([1, 2, 3]);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    const result = await setWishlistSaved(2, false);
    expect(result).toEqual({ ok: false, error: "failed" });
    expect(getWishlistSnapshot().ids).toEqual([1, 2, 3]);
    expect(getWishlistSnapshot().lastError).toMatchObject({
      productId: 2,
      kind: "failed",
    });
  });

  it("returns a stable idle server snapshot", () => {
    const first = getWishlistServerSnapshot();
    const second = getWishlistServerSnapshot();
    expect(first).toBe(second);
    expect(first.status).toBe("idle");
    expect(first.ids).toEqual([]);
  });
});
