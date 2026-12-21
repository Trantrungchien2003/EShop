import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { proxy } from "./proxy";

function requestFor(path: string, acceptLanguage: string) {
  return new NextRequest(`https://shop.test${path}`, {
    headers: { "accept-language": acceptLanguage },
  });
}

describe("proxy", () => {
  it.each([
    ["/", "vi-VN", "/vi"],
    ["/", "en-US", "/en"],
    [
      "/products/thermal-printer?page=2",
      "en",
      "/en/products/thermal-printer?page=2",
    ],
    ["/video", "vi", "/vi/video"],
  ])("redirects %s for %s to %s", (path, acceptLanguage, expected) => {
    const response = proxy(requestFor(path, acceptLanguage));
    expect(response?.headers.get("location")).toBe(
      `https://shop.test${expected}`,
    );
  });

  it("keeps the language already in the URL", () => {
    expect(proxy(requestFor("/en/products", "vi"))).toBeUndefined();
  });
});
