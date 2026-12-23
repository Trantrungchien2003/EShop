import { afterEach, describe, expect, it, vi } from "vitest";

import { lookupWarranty, parseWarrantyLookupResponse } from "./lookup-warranty";

const SAMPLE_WARRANTY = {
  serialNumber: "SN-2026-0001",
  sku: "POS-T10",
  productName: "Máy POS cảm ứng T10",
  startDate: "2026-12-23",
  endDate: "2027-12-22",
  isCovered: true,
};

describe("parseWarrantyLookupResponse", () => {
  it("returns found for a valid 200 warranty payload", () => {
    expect(parseWarrantyLookupResponse(200, SAMPLE_WARRANTY)).toEqual({
      status: "found",
      warranty: SAMPLE_WARRANTY,
    });

    const expired = { ...SAMPLE_WARRANTY, isCovered: false };
    expect(parseWarrantyLookupResponse(200, expired)).toEqual({
      status: "found",
      warranty: expired,
    });
  });

  it("returns failed when 200 has an incomplete or invalid payload", () => {
    expect(parseWarrantyLookupResponse(200, null)).toEqual({
      status: "failed",
    });
    expect(parseWarrantyLookupResponse(200, [])).toEqual({ status: "failed" });
    expect(
      parseWarrantyLookupResponse(200, {
        ...SAMPLE_WARRANTY,
        isCovered: "yes",
      }),
    ).toEqual({ status: "failed" });
    expect(
      parseWarrantyLookupResponse(200, {
        serialNumber: "SN-2026-0001",
      }),
    ).toEqual({ status: "failed" });
  });

  it("maps 404, 429, and other error statuses", () => {
    expect(parseWarrantyLookupResponse(404, null)).toEqual({
      status: "notFound",
    });
    expect(parseWarrantyLookupResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parseWarrantyLookupResponse(400, { error: "bad" })).toEqual({
      status: "failed",
    });
    expect(parseWarrantyLookupResponse(500, null)).toEqual({
      status: "failed",
    });
  });
});

describe("lookupWarranty", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("normalizes the serial number and posts to /api/warranty/lookup", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(SAMPLE_WARRANTY), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await lookupWarranty({
      serialNumber: "  sn-2026-0001  ",
      language: "vi",
    });

    expect(result).toEqual({ status: "found", warranty: SAMPLE_WARRANTY });
    expect(fetchMock).toHaveBeenCalledWith("/api/warranty/lookup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        serialNumber: "SN-2026-0001",
        language: "vi",
      }),
      signal: undefined,
    });
  });

  it("maps 404, 429, malformed JSON, and network failures", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("", { status: 404 }))
      .mockResolvedValueOnce(new Response("", { status: 429 }))
      .mockResolvedValueOnce(new Response("not-json", { status: 200 }))
      .mockRejectedValueOnce(new TypeError("Network error"));
    vi.stubGlobal("fetch", fetchMock);

    expect(
      await lookupWarranty({ serialNumber: "SN-1", language: "en" }),
    ).toEqual({ status: "notFound" });
    expect(
      await lookupWarranty({ serialNumber: "SN-1", language: "en" }),
    ).toEqual({ status: "tooManyRequests" });
    expect(
      await lookupWarranty({ serialNumber: "SN-1", language: "en" }),
    ).toEqual({ status: "failed" });
    expect(
      await lookupWarranty({ serialNumber: "SN-1", language: "en" }),
    ).toEqual({ status: "failed" });
  });

  it("rethrows AbortError when the request is aborted", async () => {
    const abortError = new DOMException("Aborted", "AbortError");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(abortError));

    await expect(
      lookupWarranty({ serialNumber: "SN-1", language: "vi" }),
    ).rejects.toBe(abortError);
  });
});
