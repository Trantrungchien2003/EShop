import { describe, expect, it } from "vitest";

import {
  buildBrandSearchHref,
  buildCategoryBrandChips,
  buildCategoryFilterHref,
  buildQuickFilterChips,
} from "./filter-links";

describe("buildCategoryFilterHref", () => {
  it("builds filter links compatible with catalog-filters URL format", () => {
    expect(
      buildCategoryFilterHref(
        "/vi/categories/may-in-nhiet",
        "paperWidth",
        "80mm",
      ),
    ).toBe("/vi/categories/may-in-nhiet?paperWidth=80mm");
    expect(
      buildCategoryFilterHref("/en/categories/pos-machines", "brand", 1),
    ).toBe("/en/categories/pos-machines?brand=1");
    expect(
      buildCategoryFilterHref(
        "/en/categories/barcode-scanners",
        "connectivity",
        "2.4G",
      ),
    ).toBe("/en/categories/barcode-scanners?connectivity=2.4G");
  });
});

describe("buildBrandSearchHref", () => {
  it("links to the localized search page filtered by brand id", () => {
    expect(buildBrandSearchHref("vi", 1)).toBe("/vi/search?brand=1");
    expect(buildBrandSearchHref("en", 4)).toBe("/en/search?brand=4");
  });
});

describe("buildQuickFilterChips", () => {
  it("combines spec facets, omits zero counts, sorts by count desc and caps the list", () => {
    const chips = buildQuickFilterChips(
      {
        brands: [{ id: 1, name: "OCOM", count: 7, logoUrl: null }],
        connectivity: [
          { value: "USB", count: 7 },
          { value: "LAN", count: 2 },
          { value: "Empty", count: 0 },
        ],
        paperWidth: [
          { value: "80mm", count: 3 },
          { value: "110mm", count: 3 },
        ],
        barcodeType: [{ value: "2D", count: 5 }],
      },
      "/vi/categories/may-in-nhiet",
      4,
    );

    expect(chips).toEqual([
      {
        param: "connectivity",
        value: "USB",
        count: 7,
        href: "/vi/categories/may-in-nhiet?connectivity=USB",
      },
      {
        param: "barcodeType",
        value: "2D",
        count: 5,
        href: "/vi/categories/may-in-nhiet?barcodeType=2D",
      },
      {
        param: "paperWidth",
        value: "110mm",
        count: 3,
        href: "/vi/categories/may-in-nhiet?paperWidth=110mm",
      },
      {
        param: "paperWidth",
        value: "80mm",
        count: 3,
        href: "/vi/categories/may-in-nhiet?paperWidth=80mm",
      },
    ]);
  });
});

describe("buildCategoryBrandChips", () => {
  it("maps positive brand counts to category brand filter links", () => {
    expect(
      buildCategoryBrandChips(
        {
          brands: [
            { id: 1, name: "OCOM", count: 9, logoUrl: null },
            { id: 2, name: "Unused", count: 0, logoUrl: null },
          ],
          connectivity: [],
          paperWidth: [],
          barcodeType: [],
        },
        "/en/categories/barcode-scanners",
      ),
    ).toEqual([
      {
        id: 1,
        name: "OCOM",
        count: 9,
        href: "/en/categories/barcode-scanners?brand=1",
      },
    ]);
  });
});
