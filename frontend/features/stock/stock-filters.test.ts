import { describe, expect, it } from "vitest";

import {
  readMovementsPage,
  readStockFilters,
  STOCK_MOVEMENTS_PAGE_SIZE,
  STOCK_PAGE_SIZE,
  toMovementsApiQueryString,
  toMovementsQueryString,
  toStockApiQueryString,
  toStockQueryString,
  type StockFilters,
} from "./stock-filters";

describe("readStockFilters", () => {
  it("returns defaults when params are missing", () => {
    expect(readStockFilters({})).toEqual({
      search: "",
      lowStock: false,
      page: 1,
    });
  });

  it("reads and trims valid values including lowStock=true", () => {
    expect(
      readStockFilters({
        search: "  XP-Q200  ",
        lowStock: " true ",
        page: " 3 ",
      }),
    ).toEqual({
      search: "XP-Q200",
      lowStock: true,
      page: 3,
    });
  });

  it("ignores invalid page and lowStock values", () => {
    for (const invalidPage of ["0", "-2", "abc", "1.5", "100000", ""]) {
      expect(readStockFilters({ page: invalidPage })).toEqual({
        search: "",
        lowStock: false,
        page: 1,
      });
    }

    for (const invalidLowStock of ["false", "1", "yes", "TRUE", ""]) {
      expect(readStockFilters({ lowStock: invalidLowStock })).toEqual({
        search: "",
        lowStock: false,
        page: 1,
      });
    }
  });

  it("ignores repeated query parameters", () => {
    expect(
      readStockFilters({
        search: ["may in", "dau doc"],
        lowStock: ["true", "true"],
        page: ["2", "3"],
      }),
    ).toEqual({
      search: "",
      lowStock: false,
      page: 1,
    });
  });

  it("caps search at 100 characters", () => {
    const longSearch = "a".repeat(140);
    expect(readStockFilters({ search: longSearch }).search).toBe(
      "a".repeat(100),
    );
  });
});

describe("toStockQueryString", () => {
  it("returns an empty string for default filters", () => {
    expect(toStockQueryString({ search: "", lowStock: false, page: 1 })).toBe(
      "",
    );
  });

  it("omits page 1 and false lowStock, and encodes active filters", () => {
    expect(
      toStockQueryString({ search: "may in", lowStock: false, page: 1 }),
    ).toBe("?search=may+in");
    expect(toStockQueryString({ search: "", lowStock: true, page: 1 })).toBe(
      "?lowStock=true",
    );
    expect(toStockQueryString({ search: "XP", lowStock: true, page: 2 })).toBe(
      "?search=XP&lowStock=true&page=2",
    );
  });

  it("round-trips with readStockFilters", () => {
    const cases: StockFilters[] = [
      { search: "", lowStock: false, page: 1 },
      { search: "XP-Q200", lowStock: false, page: 1 },
      { search: "máy in hóa đơn", lowStock: true, page: 4 },
      { search: "", lowStock: true, page: 2 },
    ];

    for (const filters of cases) {
      const query = toStockQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readStockFilters(parsed)).toEqual(filters);
    }
  });
});

describe("toStockApiQueryString", () => {
  it("includes page and pageSize with optional search and lowStock", () => {
    expect(
      toStockApiQueryString({ search: "", lowStock: false, page: 1 }),
    ).toBe(`?page=1&pageSize=${STOCK_PAGE_SIZE}`);
    expect(
      toStockApiQueryString({ search: "XP-80", lowStock: true, page: 3 }),
    ).toBe(`?search=XP-80&lowStock=true&page=3&pageSize=${STOCK_PAGE_SIZE}`);
  });
});

describe("movements pagination helpers", () => {
  it("reads valid page numbers and defaults invalid values to 1", () => {
    expect(readMovementsPage({})).toBe(1);
    expect(readMovementsPage({ page: " 5 " })).toBe(5);
    expect(readMovementsPage({ page: "0" })).toBe(1);
    expect(readMovementsPage({ page: "-1" })).toBe(1);
    expect(readMovementsPage({ page: "abc" })).toBe(1);
    expect(readMovementsPage({ page: "100000" })).toBe(1);
    expect(readMovementsPage({ page: ["2", "3"] })).toBe(1);
  });

  it("builds browser and API query strings", () => {
    expect(toMovementsQueryString(1)).toBe("");
    expect(toMovementsQueryString(0)).toBe("");
    expect(toMovementsQueryString(4)).toBe("?page=4");
    expect(toMovementsApiQueryString(2)).toBe(
      `?page=2&pageSize=${STOCK_MOVEMENTS_PAGE_SIZE}`,
    );
  });
});
