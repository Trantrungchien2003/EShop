import { describe, expect, it } from "vitest";

import { GUIDE_SLUGS } from "./guides/guide-slugs";
import { buildSitemapEntries, STATIC_SITEMAP_PATHS } from "./sitemap";

describe("buildSitemapEntries", () => {
  it("lists the guides hub and each guide with bilingual alternates", () => {
    const entries = buildSitemapEntries("https://shop.example", null);
    for (const path of [
      "/guides",
      ...GUIDE_SLUGS.map((slug) => `/guides/${slug}`),
    ]) {
      const vi = `https://shop.example/vi${path}`;
      const en = `https://shop.example/en${path}`;
      const alternates = { languages: { vi, en, "x-default": vi } };
      expect(entries).toContainEqual({ url: vi, alternates });
      expect(entries).toContainEqual({ url: en, alternates });
    }
  });

  it("returns both languages for all static pages when catalog data is unavailable", () => {
    const entries = buildSitemapEntries("https://shop.example/", null);

    expect(entries).toHaveLength(STATIC_SITEMAP_PATHS.length * 2);
    expect(entries[0]).toEqual({
      url: "https://shop.example/vi",
      alternates: {
        languages: {
          vi: "https://shop.example/vi",
          en: "https://shop.example/en",
          "x-default": "https://shop.example/vi",
        },
      },
    });
    expect(entries[1]).toEqual({
      url: "https://shop.example/en",
      alternates: {
        languages: {
          vi: "https://shop.example/vi",
          en: "https://shop.example/en",
          "x-default": "https://shop.example/vi",
        },
      },
    });

    const urls = entries.map((entry) => entry.url);
    expect(urls).toContain("https://shop.example/vi/on-sale");
    expect(urls).toContain("https://shop.example/en/on-sale");
    expect(urls).toContain("https://shop.example/vi/bundle-builder");
    expect(urls).toContain("https://shop.example/en/bundle-builder");
    expect(urls).toContain("https://shop.example/vi/warranty-check");
    expect(urls).toContain("https://shop.example/en/warranty-check");
    expect(urls).toContain("https://shop.example/vi/repair-request");
    expect(urls).toContain("https://shop.example/en/repair-request");
    expect(urls).not.toContain("https://shop.example/vi/repair-tracking");
    expect(urls).not.toContain("https://shop.example/en/repair-tracking");
    expect(urls).toContain("https://shop.example/vi/about");
    expect(urls).toContain("https://shop.example/en/about");
    expect(urls).toContain("https://shop.example/vi/contact");
    expect(urls).toContain("https://shop.example/en/contact");
    expect(urls).toContain("https://shop.example/vi/policies/warranty");
    expect(urls).toContain("https://shop.example/en/policies/warranty");
    expect(urls).toContain("https://shop.example/vi/policies/returns");
    expect(urls).toContain("https://shop.example/en/policies/returns");
    expect(urls).toContain("https://shop.example/vi/policies/shipping-payment");
    expect(urls).toContain("https://shop.example/en/policies/shipping-payment");
    expect(urls).toContain("https://shop.example/vi/policies/privacy");
    expect(urls).toContain("https://shop.example/en/policies/privacy");
  });

  it("includes categories and products with their translated slugs and alternates", () => {
    const entries = buildSitemapEntries("https://shop.example", {
      articles: [{ vi: "bai", en: "post" }],
      categories: [{ vi: "may-in-nhiet", en: "thermal-printers" }],
      products: [{ vi: "may-in-ocpp-80a", en: "ocpp-80a-printer" }],
    });

    expect(entries).toHaveLength((STATIC_SITEMAP_PATHS.length + 3) * 2);
    expect(STATIC_SITEMAP_PATHS).toContain("/articles");
    expect(
      entries.find((e) => e.url === "https://shop.example/vi/articles/bai")
        ?.alternates?.languages?.en,
    ).toBe("https://shop.example/en/articles/post");

    expect(entries).toContainEqual({
      url: "https://shop.example/vi/categories/may-in-nhiet",
      alternates: {
        languages: {
          vi: "https://shop.example/vi/categories/may-in-nhiet",
          en: "https://shop.example/en/categories/thermal-printers",
          "x-default": "https://shop.example/vi/categories/may-in-nhiet",
        },
      },
    });
    expect(entries).toContainEqual({
      url: "https://shop.example/en/categories/thermal-printers",
      alternates: {
        languages: {
          vi: "https://shop.example/vi/categories/may-in-nhiet",
          en: "https://shop.example/en/categories/thermal-printers",
          "x-default": "https://shop.example/vi/categories/may-in-nhiet",
        },
      },
    });
    expect(entries).toContainEqual({
      url: "https://shop.example/vi/products/may-in-ocpp-80a",
      alternates: {
        languages: {
          vi: "https://shop.example/vi/products/may-in-ocpp-80a",
          en: "https://shop.example/en/products/ocpp-80a-printer",
          "x-default": "https://shop.example/vi/products/may-in-ocpp-80a",
        },
      },
    });
    expect(entries).toContainEqual({
      url: "https://shop.example/en/products/ocpp-80a-printer",
      alternates: {
        languages: {
          vi: "https://shop.example/vi/products/may-in-ocpp-80a",
          en: "https://shop.example/en/products/ocpp-80a-printer",
          "x-default": "https://shop.example/vi/products/may-in-ocpp-80a",
        },
      },
    });
  });
});
