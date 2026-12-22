import { afterEach, describe, expect, it, vi } from "vitest";

import {
  getWishlistIds,
  getWishlistProducts,
  removeWishlistProduct,
  saveWishlistProduct,
} from "./wishlist-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("wishlist-api", () => {
  it("loads and sanitizes saved product ids", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response(JSON.stringify([12, 12, 0, -1, 5]), { status: 200 }),
        ),
    );

    expect(await getWishlistIds()).toEqual({ status: "ok", data: [12, 5] });
  });

  it("maps 401, 404 and 409 wishlistFull responses cleanly", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ reason: "wishlistFull" }), {
          status: 409,
          headers: { "content-type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await saveWishlistProduct(10)).toEqual({ status: "ok" });
    expect(await saveWishlistProduct(11)).toEqual({ status: "wishlistFull" });
    expect(await saveWishlistProduct(12)).toEqual({ status: "notFound" });
    expect(await removeWishlistProduct(12)).toEqual({ status: "unauthorized" });
    expect(await removeWishlistProduct(12)).toEqual({ status: "ok" });
  });

  it("returns unauthorized or failed when fetching wishlist products fails", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockRejectedValueOnce(new Error("Network error"));
    vi.stubGlobal("fetch", fetchMock);

    expect(await getWishlistProducts("vi")).toEqual({ status: "unauthorized" });
    expect(await getWishlistProducts("en")).toEqual({ status: "failed" });
  });
});
