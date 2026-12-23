import { afterEach, describe, expect, it, vi } from "vitest";

import { getSaveErrorMessage, saveToApi, type SaveResult } from "./save-to-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("saveToApi", () => {
  it.each<[number | "networkError", SaveResult]>([
    [200, { status: "saved" }],
    [201, { status: "saved" }],
    [204, { status: "saved" }],
    [401, { status: "signedOut" }],
    [403, { status: "forbidden" }],
    [404, { status: "notFound" }],
    [412, { status: "outdated" }],
    [413, { status: "tooLarge" }],
    [500, { status: "failed" }],
    ["networkError", { status: "failed" }],
  ])("maps %s to %j", async (outcome, expected) => {
    const fetchMock =
      outcome === "networkError"
        ? vi.fn().mockRejectedValue(new TypeError("Network error"))
        : vi.fn().mockResolvedValue(new Response(null, { status: outcome }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      saveToApi("POST", "/api/admin/brands", { name: "Xprinter" }),
    ).resolves.toEqual(expected);
  });

  it("returns invalid with the error keys for 400 with errors", async () => {
    const response = new Response(
      JSON.stringify({
        errors: {
          priceVnd: ["Invalid"],
          "specs.connectivity": ["Too many values"],
        },
      }),
      {
        status: 400,
        headers: { "content-type": "application/json" },
      },
    );
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(
      saveToApi("POST", "/api/admin/products", { sku: "XP-1" }),
    ).resolves.toEqual({
      status: "invalid",
      fields: ["priceVnd", "specs.connectivity"],
      errors: {
        priceVnd: ["Invalid"],
        "specs.connectivity": ["Too many values"],
      },
    });
  });

  it("returns invalid with empty fields for 400 without errors", async () => {
    const response = new Response(JSON.stringify({}), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(
      saveToApi("POST", "/api/admin/products", { sku: "XP-1" }),
    ).resolves.toEqual({
      status: "invalid",
      fields: [],
      errors: {},
    });
  });

  it("returns duplicate with the taken fields for 409", async () => {
    const response = new Response(
      JSON.stringify({ fields: ["vi.slug", "en.slug"] }),
      {
        status: 409,
        headers: { "content-type": "application/json" },
      },
    );
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(
      saveToApi("PUT", "/api/admin/categories/1", { sortOrder: 1 }),
    ).resolves.toEqual({
      status: "duplicate",
      fields: ["vi.slug", "en.slug"],
    });
  });

  it("returns conflict with reason and payload for 409 with reason", async () => {
    const response = new Response(
      JSON.stringify({ reason: "notEnoughStock", stock: 3 }),
      {
        status: 409,
        headers: { "content-type": "application/json" },
      },
    );
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(
      saveToApi("POST", "/api/admin/stock/removals", {
        productId: 1,
        quantity: 5,
        reason: "damaged",
      }),
    ).resolves.toEqual({
      status: "conflict",
      reason: "notEnoughStock",
      data: { reason: "notEnoughStock", stock: 3 },
    });
  });

  it("sends the method, JSON header, and serialized body", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const body = { name: "Xprinter", slug: "xprinter", isActive: true };
    await saveToApi("POST", "/api/admin/brands", body);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/admin/brands");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "content-type": "application/json" });
    expect(init.body).toBe(JSON.stringify(body));
  });

  it("returns a JSON response body as data", async () => {
    const payload = { id: 7, url: "/files/photo.jpg" };
    const response = new Response(JSON.stringify(payload), {
      status: 201,
      headers: { "content-type": "application/json" },
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(response));

    await expect(
      saveToApi<typeof payload>("POST", "/api/admin/products/1/images"),
    ).resolves.toEqual({ status: "saved", data: payload });
  });

  it("sends FormData as is without headers", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    const formData = new FormData();
    formData.append("title", "Driver");
    await saveToApi("POST", "/api/admin/products/1/downloads", formData);

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
    expect(init.body).toBe(formData);
    expect(init.headers).toBeUndefined();
  });

  it("sends DELETE without body or headers", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await saveToApi("DELETE", "/api/admin/products/1/images/2");

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/admin/products/1/images/2");
    expect(init.method).toBe("DELETE");
    expect(init.body).toBeUndefined();
    expect(init.headers).toBeUndefined();
  });
});

describe("getSaveErrorMessage", () => {
  it("returns null only when saved", () => {
    expect(getSaveErrorMessage({ status: "saved" })).toBeNull();

    const errors: SaveResult[] = [
      { status: "duplicate", fields: ["slug"] },
      {
        status: "conflict",
        reason: "notEnoughStock",
        data: { reason: "notEnoughStock", stock: 2 },
      },
      { status: "invalid", fields: ["sku"], errors: { sku: ["Invalid"] } },
      { status: "signedOut" },
      { status: "forbidden" },
      { status: "notFound" },
      { status: "outdated" },
      { status: "tooLarge" },
      { status: "failed" },
    ];
    for (const result of errors) {
      expect(getSaveErrorMessage(result)).toEqual(expect.any(String));
      expect(getSaveErrorMessage(result)).not.toBe("");
    }
  });
});
