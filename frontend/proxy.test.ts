import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { config, proxy } from "./proxy";

function requestFor(path: string, headers: Record<string, string>) {
  return new NextRequest(`https://shop.test${path}`, { headers });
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
  ])("redirects %s for %s to %s", (path, acceptLanguage, expected) => {
    const response = proxy(
      requestFor(path, { "accept-language": acceptLanguage }),
    );
    expect(response?.headers.get("location")).toBe(
      `https://shop.test${expected}`,
    );
  });

  it("keeps the language already in the URL", () => {
    expect(
      proxy(requestFor("/en/products", { "accept-language": "vi" })),
    ).toBeUndefined();
  });
});

describe("proxy on admin pages", () => {
  it.each([
    ["/admin", "%2Fadmin"],
    ["/admin/orders?page=2", "%2Fadmin%2Forders%3Fpage%3D2"],
  ])("sends visitors of %s to the sign-in page", (path, returnUrl) => {
    const response = proxy(requestFor(path, {}));
    expect(response?.headers.get("location")).toBe(
      `https://shop.test/admin/sign-in?returnUrl=${returnUrl}`,
    );
  });

  it("lets visitors open the sign-in page", () => {
    expect(proxy(requestFor("/admin/sign-in", {}))).toBeUndefined();
  });

  it.each(["EShop.Session=x", "EShop.SessionC1=x"])(
    "leaves a request with the cookie %s to the page",
    (cookie) => {
      expect(proxy(requestFor("/admin/orders", { cookie }))).toBeUndefined();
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
