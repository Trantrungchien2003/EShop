import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { config, proxy } from "./proxy";

function requestFor(
  path: string,
  headers: Record<string, string>,
  method = "GET",
) {
  return new NextRequest(`https://shop.test${path}`, { headers, method });
}

describe("proxy on customer pages", () => {
  it.each([
    ["/", "vi-VN", "/vi"],
    ["/", "en-US", "/en"],
    [
      "/products/thermal-printer?page=2",
      "en",
      "/en/products/thermal-printer?page=2",
    ],
    ["/video", "vi", "/vi/video"],
    ["/administration", "vi", "/vi/administration"],
  ])("redirects %s for %s to %s", async (path, acceptLanguage, expected) => {
    const response = await proxy(
      requestFor(path, { "accept-language": acceptLanguage }),
    );
    expect(response?.headers.get("location")).toBe(
      `https://shop.test${expected}`,
    );
  });

  it("keeps the language already in the URL", async () => {
    expect(
      await proxy(requestFor("/en/products", { "accept-language": "vi" })),
    ).toBeUndefined();
  });
});

describe("proxy on pages named by a slug", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function answerWith(status: number, body: unknown = null) {
    const fetchMock = vi.fn<typeof fetch>(
      async () =>
        new Response(body === null ? null : JSON.stringify(body), { status }),
    );
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it.each([
    ["/vi/products/khong-co-may-nay", "/api/products/khong-co-may-nay"],
    ["/en/articles/no-such-guide", "/api/articles/no-such-guide"],
  ])(
    "gives %s the not-found page when the API does not have it",
    async (path, apiPath) => {
      const fetchMock = answerWith(404);
      const response = await proxy(requestFor(path, {}));

      expect(response?.headers.get("x-middleware-rewrite")).toBe(
        `https://shop.test/${path.split("/")[1]}/__not-found`,
      );
      expect(String(fetchMock.mock.calls[0][0])).toContain(apiPath);
    },
  );

  it("leaves a page the API has to the page and remembers it", async () => {
    const fetchMock = answerWith(200, {});
    const path = "/vi/products/may-in-co-that";

    expect(await proxy(requestFor(path, {}))).toBeUndefined();
    expect(await proxy(requestFor(path, {}))).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["an error", () => answerWith(500)],
    [
      "no answer",
      () =>
        vi.stubGlobal(
          "fetch",
          vi.fn<typeof fetch>(async () => {
            throw new TypeError("fetch failed");
          }),
        ),
    ],
  ])("leaves the page to decide when the API gives %s", async (_, stub) => {
    stub();
    expect(
      await proxy(requestFor("/vi/products/khong-ro", {})),
    ).toBeUndefined();
  });

  it("finds a category by the slug of either language", async () => {
    const fetchMock = answerWith(200, [
      {
        id: 1,
        vi: { name: "Máy in", slug: "may-in" },
        en: { name: "Printers", slug: "printers" },
      },
    ]);

    expect(
      await proxy(requestFor("/vi/categories/printers", {})),
    ).toBeUndefined();
    const missing = await proxy(requestFor("/vi/categories/khong-co", {}));
    expect(missing?.headers.get("x-middleware-rewrite")).toBe(
      "https://shop.test/vi/__not-found",
    );
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/api\/categories$/);
  });

  it.each([
    ["/vi/cart", "GET"],
    ["/vi/products", "GET"],
    ["/vi/products/may-in/khac", "GET"],
    ["/vi/products/may-in", "POST"],
  ])("does not ask the API for %s (%s)", async (path, method) => {
    const fetchMock = answerWith(404);
    expect(await proxy(requestFor(path, {}, method))).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("proxy on admin pages", () => {
  it.each([
    ["/admin", "%2Fadmin"],
    ["/admin/orders?page=2", "%2Fadmin%2Forders%3Fpage%3D2"],
  ])("sends visitors of %s to the sign-in page", async (path, returnUrl) => {
    const response = await proxy(requestFor(path, {}));
    expect(response?.headers.get("location")).toBe(
      `https://shop.test/admin/sign-in?returnUrl=${returnUrl}`,
    );
  });

  it("lets visitors open the sign-in page", async () => {
    expect(await proxy(requestFor("/admin/sign-in", {}))).toBeUndefined();
  });

  it.each(["EShop.Session=x", "EShop.SessionC1=x"])(
    "leaves a request with the cookie %s to the page",
    async (cookie) => {
      expect(
        await proxy(requestFor("/admin/orders", { cookie })),
      ).toBeUndefined();
    },
  );
});

describe("proxy matcher", () => {
  const pattern = new RegExp(`^${config.matcher[0]}$`);

  it.each([
    "/sitemap.xml",
    "/robots.txt",
    "/icon.svg",
    "/icon",
    "/apple-icon",
    "/favicon.ico",
    "/api/sitemap",
    "/_next/static/chunk.js",
  ])("skips %s", (path) => {
    expect(pattern.test(path)).toBe(false);
  });

  it.each(["/", "/about", "/policies/warranty", "/admin", "/icons"])(
    "matches %s",
    (path) => {
      expect(pattern.test(path)).toBe(true);
    },
  );
});
