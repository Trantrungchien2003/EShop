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

  it("falls back to the other language home page for non-category routes", () => {
    expect(getSwitchLanguageHref("/vi", "", "vi", CATEGORIES)).toBe("/en");
    expect(
      getSwitchLanguageHref("/en/products/xprinter-q200", "", "en", CATEGORIES),
    ).toBe("/vi");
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
