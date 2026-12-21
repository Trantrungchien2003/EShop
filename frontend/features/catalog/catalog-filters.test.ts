import { describe, expect, it } from "vitest";

import {
  countActiveFilters,
  getActiveFilterChips,
  MAX_FILTER_VALUES,
  readCatalogFilters,
  toApiQuery,
  toFiltersApiQuery,
  toQueryString,
  type CatalogFilters,
} from "./catalog-filters";

describe("readCatalogFilters", () => {
  it("returns defaults when params are empty", () => {
    expect(readCatalogFilters({}, "VND")).toEqual({
      brand: [],
      connectivity: [],
      paperWidth: [],
      barcodeType: [],
      minPrice: null,
      maxPrice: null,
      currency: null,
      sort: "newest",
      page: 1,
    });
  });

  it("reads repeated filters, trims values, and removes blanks and duplicates", () => {
    expect(
      readCatalogFilters(
        {
          brand: ["1", " 2 ", "1", "0", "-3", "abc"],
          connectivity: [" USB ", "", "LAN", "USB", "   "],
          paperWidth: "80mm",
          barcodeType: ["1D", "2D", "1D"],
          sort: "priceAsc",
          page: "3",
        },
        "VND",
      ),
    ).toEqual({
      brand: [1, 2],
      connectivity: ["USB", "LAN"],
      paperWidth: ["80mm"],
      barcodeType: ["1D", "2D"],
      minPrice: null,
      maxPrice: null,
      currency: null,
      sort: "priceAsc",
      page: 3,
    });
  });

  it("caps each repeated filter at 20 values and ignores values over 100 characters", () => {
    const brands = Array.from({ length: 25 }, (_, index) => String(index + 1));
    const specs = [
      "a".repeat(101),
      ...Array.from({ length: 25 }, (_, index) => `opt-${index + 1}`),
    ];

    const result = readCatalogFilters(
      { brand: brands, connectivity: specs },
      "VND",
    );

    expect(result.brand).toHaveLength(MAX_FILTER_VALUES);
    expect(result.brand[0]).toBe(1);
    expect(result.brand[19]).toBe(20);
    expect(result.connectivity).toHaveLength(MAX_FILTER_VALUES);
    expect(result.connectivity[0]).toBe("opt-1");
  });

  it("parses VND prices including thousands separators and swaps inverted bounds", () => {
    expect(
      readCatalogFilters(
        {
          minPrice: "2.000.000",
          maxPrice: "1.000.000",
          currency: "vnd",
        },
        "VND",
      ),
    ).toMatchObject({
      minPrice: 1000000,
      maxPrice: 2000000,
      currency: "VND",
    });
  });

  it("parses USD decimal prices and rejects invalid formats", () => {
    expect(
      readCatalogFilters(
        {
          minPrice: "52.5",
          maxPrice: "199.99",
          currency: "usd",
        },
        "USD",
      ),
    ).toMatchObject({
      minPrice: 52.5,
      maxPrice: 199.99,
      currency: "USD",
    });

    expect(
      readCatalogFilters(
        {
          minPrice: "1.000.000",
          maxPrice: "-10",
          currency: "usd",
        },
        "USD",
      ),
    ).toMatchObject({
      minPrice: null,
      maxPrice: null,
      currency: null,
    });
  });

  it("ignores price filters when address currency does not match visitor currency", () => {
    expect(
      readCatalogFilters(
        {
          minPrice: "100",
          maxPrice: "500",
          currency: "usd",
        },
        "VND",
      ),
    ).toMatchObject({
      minPrice: null,
      maxPrice: null,
      currency: null,
    });

    expect(
      readCatalogFilters(
        {
          minPrice: "1000000",
        },
        "VND",
      ),
    ).toMatchObject({
      minPrice: null,
      maxPrice: null,
      currency: null,
    });
  });

  it("ignores out-of-range pages and invalid sort values", () => {
    expect(
      readCatalogFilters({ page: "0", sort: "popular" }, "VND"),
    ).toMatchObject({ page: 1, sort: "newest" });
    expect(readCatalogFilters({ page: "10000" }, "VND")).toMatchObject({
      page: 1,
    });
    expect(readCatalogFilters({ page: "9999" }, "VND")).toMatchObject({
      page: 9999,
    });
  });
});

describe("toQueryString", () => {
  it("returns empty string for default filters", () => {
    const empty: CatalogFilters = {
      brand: [],
      connectivity: [],
      paperWidth: [],
      barcodeType: [],
      minPrice: null,
      maxPrice: null,
      currency: null,
      sort: "newest",
      page: 1,
    };
    expect(toQueryString(empty)).toBe("");
  });

  it("serializes repeated filters, price with currency, sort, and page > 1", () => {
    const filters: CatalogFilters = {
      brand: [1, 3],
      connectivity: ["USB", "LAN"],
      paperWidth: ["80mm"],
      barcodeType: [],
      minPrice: 500000,
      maxPrice: 1500000,
      currency: "VND",
      sort: "priceDesc",
      page: 2,
    };

    expect(toQueryString(filters)).toBe(
      "?brand=1&brand=3&connectivity=USB&connectivity=LAN&paperWidth=80mm&minPrice=500000&maxPrice=1500000&currency=vnd&sort=priceDesc&page=2",
    );
  });

  it("includes q for search scope and omits categoryId and onSale", () => {
    const empty: CatalogFilters = {
      brand: [],
      connectivity: [],
      paperWidth: [],
      barcodeType: [],
      minPrice: null,
      maxPrice: null,
      currency: null,
      sort: "newest",
      page: 1,
    };

    expect(toQueryString(empty, { search: "may in" })).toBe("?q=may+in");
    expect(
      toQueryString(
        { ...empty, brand: [2], sort: "priceAsc" },
        { search: "may in" },
      ),
    ).toBe("?q=may+in&brand=2&sort=priceAsc");
    expect(toQueryString(empty, { categoryId: 5 })).toBe("");
    expect(toQueryString(empty, { onSale: true })).toBe("");
  });
});

describe("toApiQuery", () => {
  it("maps brand to brandId and includes required API parameters for category scope", () => {
    const filters: CatalogFilters = {
      brand: [4, 7],
      connectivity: ["USB"],
      paperWidth: [],
      barcodeType: ["2D"],
      minPrice: 50,
      maxPrice: null,
      currency: "USD",
      sort: "priceAsc",
      page: 2,
    };

    expect(
      toApiQuery(filters, {
        language: "en",
        scope: { categoryId: 12 },
        currency: "USD",
      }),
    ).toBe(
      "?language=en&categoryId=12&brandId=4&brandId=7&connectivity=USB&barcodeType=2D&minPrice=50&currency=usd&sort=priceAsc&page=2&pageSize=24",
    );
  });

  it("serializes search and onSale scopes for /api/products", () => {
    const empty = readCatalogFilters({}, "VND");

    expect(
      toApiQuery(empty, {
        language: "vi",
        scope: { search: "may in" },
        currency: "VND",
      }),
    ).toBe(
      "?language=vi&search=may+in&currency=vnd&sort=newest&page=1&pageSize=24",
    );

    expect(
      toApiQuery(empty, {
        language: "en",
        scope: { onSale: true },
        currency: "USD",
      }),
    ).toBe(
      "?language=en&onSale=true&currency=usd&sort=newest&page=1&pageSize=24",
    );
  });
});

describe("toFiltersApiQuery", () => {
  it("serializes categoryId, search, onSale, and empty scope", () => {
    expect(toFiltersApiQuery({ categoryId: 12 })).toBe("?categoryId=12");
    expect(toFiltersApiQuery({ search: "may in" })).toBe("?search=may+in");
    expect(toFiltersApiQuery({ onSale: true })).toBe("?onSale=true");
    expect(toFiltersApiQuery({})).toBe("");
  });
});

describe("getActiveFilterChips and countActiveFilters", () => {
  it("builds removable chips that reset page to 1 while keeping sort", () => {
    const filters: CatalogFilters = {
      brand: [2],
      connectivity: ["USB", "Bluetooth"],
      paperWidth: [],
      barcodeType: [],
      minPrice: 50,
      maxPrice: 120,
      currency: "USD",
      sort: "priceAsc",
      page: 3,
    };

    expect(countActiveFilters(filters)).toBe(4);

    const chips = getActiveFilterChips(filters, {
      basePath: "/en/categories/receipt-printers",
      currency: "USD",
      brands: [{ id: 2, name: "Xprinter" }],
      labels: {
        connectivity: "Connectivity",
        paperWidth: "Paper width",
        barcodeType: "Barcode type",
        priceFrom: "From",
        priceTo: "To",
      },
    });

    expect(chips).toEqual([
      {
        key: "brand-2",
        label: "Xprinter",
        href: "/en/categories/receipt-printers?connectivity=USB&connectivity=Bluetooth&minPrice=50&maxPrice=120&currency=usd&sort=priceAsc",
      },
      {
        key: "connectivity-USB",
        label: "Connectivity: USB",
        href: "/en/categories/receipt-printers?brand=2&connectivity=Bluetooth&minPrice=50&maxPrice=120&currency=usd&sort=priceAsc",
      },
      {
        key: "connectivity-Bluetooth",
        label: "Connectivity: Bluetooth",
        href: "/en/categories/receipt-printers?brand=2&connectivity=USB&minPrice=50&maxPrice=120&currency=usd&sort=priceAsc",
      },
      {
        key: "price",
        label: "$50.00 – $120.00",
        href: "/en/categories/receipt-printers?brand=2&connectivity=USB&connectivity=Bluetooth&sort=priceAsc",
      },
    ]);
  });

  it("keeps q in chip hrefs for search scope", () => {
    const filters = readCatalogFilters(
      { brand: "2", sort: "priceDesc", page: "2" },
      "VND",
    );

    const chips = getActiveFilterChips(filters, {
      basePath: "/vi/search",
      scope: { search: "may in" },
      currency: "VND",
      brands: [{ id: 2, name: "Xprinter" }],
      labels: {
        connectivity: "Cổng kết nối",
        paperWidth: "Khổ giấy",
        barcodeType: "Loại mã vạch",
        priceFrom: "Từ",
        priceTo: "Đến",
      },
    });

    expect(chips).toEqual([
      {
        key: "brand-2",
        label: "Xprinter",
        href: "/vi/search?q=may+in&sort=priceDesc",
      },
    ]);
  });
});
