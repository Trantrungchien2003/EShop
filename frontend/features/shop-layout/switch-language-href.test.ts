import { describe, expect, it } from "vitest";

import {
  getSwitchLanguageHref,
  type CategorySlugPair,
} from "./switch-language-href";

const CATEGORIES: CategorySlugPair[] = [
  { vi: "may-in-hoa-don", en: "receipt-printers" },
  { vi: "may-quet-ma-vach", en: "barcode-scanners" },
];

describe("getSwitchLanguageHref", () => {
  it("maps a Vietnamese category page to the English slug and keeps query string", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/categories/may-in-hoa-don",
        "brand=2&sort=priceAsc",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/categories/receipt-printers?brand=2&sort=priceAsc");
  });

  it("maps an English category page to the Vietnamese slug with leading question mark", () => {
    expect(
      getSwitchLanguageHref(
        "/en/categories/barcode-scanners",
        "?connectivity=USB&page=2",
        "en",
        CATEGORIES,
      ),
    ).toBe("/vi/categories/may-quet-ma-vach?connectivity=USB&page=2");
  });

  it("handles category pages without a query string or with a trailing slash", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/categories/may-in-hoa-don/",
        "",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en/categories/receipt-printers");
  });

  it("falls back to the other language home page for unknown slugs", () => {
    expect(
      getSwitchLanguageHref(
        "/vi/categories/unknown-slug",
        "brand=1",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en");
  });

  it("keeps path and query string for search and on-sale pages", () => {
    expect(
      getSwitchLanguageHref("/vi/search", "q=may+in&brand=2", "vi", CATEGORIES),
    ).toBe("/en/search?q=may+in&brand=2");
    expect(
      getSwitchLanguageHref("/en/search", "?q=printer", "en", CATEGORIES),
    ).toBe("/vi/search?q=printer");
    expect(getSwitchLanguageHref("/vi/search/", "", "vi", CATEGORIES)).toBe(
      "/en/search",
    );

    expect(
      getSwitchLanguageHref("/vi/on-sale", "sort=priceAsc", "vi", CATEGORIES),
    ).toBe("/en/on-sale?sort=priceAsc");
    expect(
      getSwitchLanguageHref("/en/on-sale/", "?page=2", "en", CATEGORIES),
    ).toBe("/vi/on-sale?page=2");
    expect(getSwitchLanguageHref("/vi/on-sale", "", "vi", CATEGORIES)).toBe(
      "/en/on-sale",
    );
  });

  it("falls back to the other language home page for non-category routes", () => {
    expect(getSwitchLanguageHref("/vi", "", "vi", CATEGORIES)).toBe("/en");
    expect(
      getSwitchLanguageHref("/en/products/xprinter-q200", "", "en", CATEGORIES),
    ).toBe("/vi");
    expect(
      getSwitchLanguageHref("/vi/search/extra", "q=x", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref("/vi/on-sale/extra", "", "vi", CATEGORIES),
    ).toBe("/en");
    expect(
      getSwitchLanguageHref(
        "/vi/categories/may-in-hoa-don/extra",
        "",
        "vi",
        CATEGORIES,
      ),
    ).toBe("/en");
  });
});
