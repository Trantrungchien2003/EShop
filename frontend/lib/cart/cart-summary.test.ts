import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CART_SUMMARY_PREFETCH_TTL_MS,
  fetchCartSummary,
  prefetchCartSummary,
  resetCartSummaryPrefetchForTests,
  type CartSummary,
  type PrefetchCartSummaryParams,
} from "./cart-summary";

const SAMPLE_SUMMARY: CartSummary = {
  currency: "vnd",
  items: [
    {
      productId: 10,
      product: null,
      quantity: 2,
      status: "available",
      maxQuantity: 5,
      unitPrice: 1200000,
      tierMinQuantity: null,
      resellerLevel: null,
      originalUnitPrice: 1500000,
      codeDiscount: null,
      lineTotal: 2400000,
      lineSavings: 600000,
    },
  ],
  subtotal: 3000000,
  codeDiscount: 0,
  savings: 600000,
  total: 2400000,
  discountCode: null,
  discountCodeError: null,
  canCheckOut: true,
};

const BASE_PARAMS: PrefetchCartSummaryParams = {
  language: "vi",
  currency: "VND",
  items: [{ productId: 10, quantity: 2 }],
};

function createJsonResponse(summary: CartSummary = SAMPLE_SUMMARY): Response {
  return new Response(JSON.stringify(summary), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function createDeferredResponse() {
  let resolve!: (value: Response) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<Response>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function flushMacrotask(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

afterEach(() => {
  resetCartSummaryPrefetchForTests();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("cart-summary prefetch", () => {
  it("reuses one promise when language, currency, and items match", async () => {
    const deferred = createDeferredResponse();
    const fetchMock = vi.fn(() => deferred.promise);
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary(BASE_PARAMS);
    prefetchCartSummary({
      language: "vi",
      currency: "VND",
      items: [{ productId: 10, quantity: 2 }],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const request = fetchCartSummary({
      language: "vi",
      currency: "VND",
      items: [{ productId: 10, quantity: 2 }],
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    deferred.resolve(createJsonResponse());
    await expect(request).resolves.toEqual(SAMPLE_SUMMARY);

    expect(fetchMock).toHaveBeenCalledWith("/api/cart/summary", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        language: "vi",
        currency: "vnd",
        items: [{ productId: 10, quantity: 2 }],
      }),
      signal: expect.any(AbortSignal),
    });
  });

  it("asks the server again once a prefetched promise has been consumed", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(createJsonResponse()));
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary(BASE_PARAMS);
    await expect(fetchCartSummary(BASE_PARAMS)).resolves.toEqual(
      SAMPLE_SUMMARY,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await expect(fetchCartSummary(BASE_PARAMS)).resolves.toEqual(
      SAMPLE_SUMMARY,
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("asks the server again when language, currency, or items differ", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(createJsonResponse()));
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary(BASE_PARAMS);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await fetchCartSummary({ ...BASE_PARAMS, language: "en" });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await fetchCartSummary({ ...BASE_PARAMS, currency: "USD" });
    expect(fetchMock).toHaveBeenCalledTimes(3);

    await fetchCartSummary({
      ...BASE_PARAMS,
      items: [{ productId: 10, quantity: 3 }],
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);

    // Fetching a different key aborts and drops the earlier prefetch, so BASE_PARAMS fetches again.
    await fetchCartSummary(BASE_PARAMS);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });

  it("aborts the prefetched fetch signal when the consumer aborts", async () => {
    const deferred = createDeferredResponse();
    const signals: (AbortSignal | null | undefined)[] = [];
    const fetchMock = vi.fn((...args: [string, RequestInit?]) => {
      signals.push(args[1]?.signal);
      return deferred.promise;
    });
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary(BASE_PARAMS);
    expect(signals).toHaveLength(1);
    expect(signals[0]).toBeInstanceOf(AbortSignal);
    expect(signals[0]?.aborted).toBe(false);

    const callerController = new AbortController();
    const request = fetchCartSummary({
      ...BASE_PARAMS,
      signal: callerController.signal,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    callerController.abort();

    await expect(request).rejects.toMatchObject({ name: "AbortError" });
    expect(signals[0]?.aborted).toBe(true);
  });

  it("aborts and drops a prefetched cart when another cart is fetched, then fetches fresh prices for the first cart", async () => {
    const firstPrefetch = createDeferredResponse();
    const signals: (AbortSignal | null | undefined)[] = [];
    const fetchMock = vi.fn((...args: [string, RequestInit?]) => {
      signals.push(args[1]?.signal);
      if (signals.length === 1) {
        return firstPrefetch.promise;
      }
      return Promise.resolve(createJsonResponse());
    });
    vi.stubGlobal("fetch", fetchMock);

    const cartA = BASE_PARAMS;
    const cartB: PrefetchCartSummaryParams = {
      ...BASE_PARAMS,
      items: [{ productId: 20, quantity: 1 }],
    };

    prefetchCartSummary(cartA);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(signals[0]?.aborted).toBe(false);

    await expect(fetchCartSummary(cartB)).resolves.toEqual(SAMPLE_SUMMARY);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(signals[0]?.aborted).toBe(true);

    await expect(fetchCartSummary(cartA)).resolves.toEqual(SAMPLE_SUMMARY);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("aborts an expired prefetch when pruning", async () => {
    vi.useFakeTimers();
    const firstPrefetch = createDeferredResponse();
    const signals: (AbortSignal | null | undefined)[] = [];
    const fetchMock = vi.fn((...args: [string, RequestInit?]) => {
      signals.push(args[1]?.signal);
      if (signals.length === 1) {
        return firstPrefetch.promise;
      }
      return Promise.resolve(createJsonResponse());
    });
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary(BASE_PARAMS);
    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(false);

    vi.advanceTimersByTime(CART_SUMMARY_PREFETCH_TTL_MS);

    await expect(fetchCartSummary(BASE_PARAMS)).resolves.toEqual(
      SAMPLE_SUMMARY,
    );
    expect(signals[0]?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("drops an expired prefetch and fetches fresh prices from the server", async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn(() => Promise.resolve(createJsonResponse()));
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary(BASE_PARAMS);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(CART_SUMMARY_PREFETCH_TTL_MS);

    await fetchCartSummary(BASE_PARAMS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not prefetch an empty cart", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary({ language: "vi", currency: "VND", items: [] });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("ignores a settled prefetched result on abort without unhandled rejections", async () => {
    const unhandledRejections: unknown[] = [];
    const onUnhandledRejection = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on("unhandledRejection", onUnhandledRejection);

    try {
      // Case 1: underlying request resolves after the caller aborts.
      const resolving = createDeferredResponse();
      vi.stubGlobal(
        "fetch",
        vi.fn(() => resolving.promise),
      );

      prefetchCartSummary(BASE_PARAMS);
      const firstController = new AbortController();
      const firstRequest = fetchCartSummary({
        ...BASE_PARAMS,
        signal: firstController.signal,
      });

      firstController.abort();
      await expect(firstRequest).rejects.toMatchObject({ name: "AbortError" });
      resolving.resolve(createJsonResponse());
      await flushMacrotask();

      // Case 2: underlying request rejects after the caller aborts.
      const rejecting = createDeferredResponse();
      vi.stubGlobal(
        "fetch",
        vi.fn(() => rejecting.promise),
      );

      prefetchCartSummary(BASE_PARAMS);
      const secondController = new AbortController();
      const secondRequest = fetchCartSummary({
        ...BASE_PARAMS,
        signal: secondController.signal,
      });

      secondController.abort();
      await expect(secondRequest).rejects.toMatchObject({ name: "AbortError" });
      rejecting.reject(new Error("Connection reset"));
      await flushMacrotask();

      expect(unhandledRejections).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandledRejection);
    }
  });

  it("rejects an already-aborted signal without consuming a pending prefetch", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(createJsonResponse()));
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary(BASE_PARAMS);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const controller = new AbortController();
    controller.abort();

    await expect(
      fetchCartSummary({ ...BASE_PARAMS, signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });

    await expect(fetchCartSummary(BASE_PARAMS)).resolves.toEqual(
      SAMPLE_SUMMARY,
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not emit an unhandled rejection when an unconsumed prefetch fails", async () => {
    const unhandledRejections: unknown[] = [];
    const onUnhandledRejection = (reason: unknown) => {
      unhandledRejections.push(reason);
    };
    process.on("unhandledRejection", onUnhandledRejection);

    try {
      vi.stubGlobal(
        "fetch",
        vi.fn(() => Promise.reject(new Error("Network down"))),
      );

      prefetchCartSummary(BASE_PARAMS);
      await flushMacrotask();

      expect(unhandledRejections).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandledRejection);
    }
  });

  it("throws when the cart summary API answers with an error status", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response(null, { status: 503 }))),
    );

    await expect(fetchCartSummary(BASE_PARAMS)).rejects.toThrow("503");
  });

  it("includes normalized discountCode in the request body and prefetch key", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(createJsonResponse()));
    vi.stubGlobal("fetch", fetchMock);

    prefetchCartSummary({ ...BASE_PARAMS, discountCode: "  tet10 " });
    await fetchCartSummary({ ...BASE_PARAMS, discountCode: "TET10" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/cart/summary", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        language: "vi",
        currency: "vnd",
        items: [{ productId: 10, quantity: 2 }],
        discountCode: "TET10",
      }),
      signal: expect.any(AbortSignal),
    });

    await fetchCartSummary({ ...BASE_PARAMS, discountCode: "OTHER20" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
