import { afterEach, describe, expect, it, vi } from "vitest";

import {
  buildLanguageAlternates,
  buildSharedAlternates,
  DEFAULT_SITE_URL,
  getSiteUrl,
  normalizeSiteUrl,
  toAbsoluteUrl,
} from "./site-url";

describe("normalizeSiteUrl", () => {
  it("falls back to the local default when missing, blank, or invalid", () => {
    expect(normalizeSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl("")).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl("   ")).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl("not-a-url")).toBe(DEFAULT_SITE_URL);
    expect(normalizeSiteUrl("ftp://shop.example")).toBe(DEFAULT_SITE_URL);
  });

  it("trims whitespace and strips trailing slashes", () => {
    expect(normalizeSiteUrl("https://shop.example")).toBe(
      "https://shop.example",
    );
    expect(normalizeSiteUrl("https://shop.example/")).toBe(
      "https://shop.example",
    );
    expect(normalizeSiteUrl("  https://shop.example///  ")).toBe(
      "https://shop.example",
    );
    expect(normalizeSiteUrl("https://shop.example/store/")).toBe(
      "https://shop.example/store",
    );
  });
});

describe("getSiteUrl", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("reads and normalizes process.env.SITE_URL", () => {
    vi.stubEnv("SITE_URL", "https://pos.example.vn/");
    expect(getSiteUrl()).toBe("https://pos.example.vn");
  });

  it("falls back to default when SITE_URL is unset", () => {
    vi.stubEnv("SITE_URL", "");
    expect(getSiteUrl()).toBe(DEFAULT_SITE_URL);
  });
});

describe("toAbsoluteUrl", () => {
  it("resolves relative paths against the site URL", () => {
    expect(
      toAbsoluteUrl("/images/products/p1/1.webp", "https://shop.example/"),
    ).toBe("https://shop.example/images/products/p1/1.webp");
    expect(toAbsoluteUrl("images/logo.png", "https://shop.example")).toBe(
      "https://shop.example/images/logo.png",
    );
  });

  it("keeps absolute http(s) URLs unchanged", () => {
    expect(
      toAbsoluteUrl("https://cdn.example/img.webp", "https://shop.example"),
    ).toBe("https://cdn.example/img.webp");
  });
});

describe("alternate link helpers", () => {
  it("builds canonical and vi/en/x-default alternates with x-default pointing to vi", () => {
    expect(
      buildLanguageAlternates("en", {
        vi: "/vi/products/may-in",
        en: "/en/products/printer",
      }),
    ).toEqual({
      canonical: "/en/products/printer",
      languages: {
        vi: "/vi/products/may-in",
        en: "/en/products/printer",
        "x-default": "/vi/products/may-in",
      },
    });

    expect(buildSharedAlternates("vi", "/about")).toEqual({
      canonical: "/vi/about",
      languages: {
        vi: "/vi/about",
        en: "/en/about",
        "x-default": "/vi/about",
      },
    });

    expect(buildSharedAlternates("en")).toEqual({
      canonical: "/en",
      languages: {
        vi: "/vi",
        en: "/en",
        "x-default": "/vi",
      },
    });
  });
});
