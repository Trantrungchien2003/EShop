import { describe, expect, it } from "vitest";

import {
  readProductFilters,
  toQueryString,
  type ProductFilters,
} from "./product-filters";

describe("readProductFilters", () => {
  it("returns defaults when params are missing", () => {
    expect(readProductFilters({})).toEqual({
      search: "",
      categoryId: "",
      brandId: "",
      isActive: "",
      page: 1,
    });
  });

  it("reads and trims valid values", () => {
    expect(
      readProductFilters({
        search: "  máy in  ",
        categoryId: " 12 ",
        brandId: "3",
        isActive: "true",
        page: "4",
      }),
    ).toEqual({
      search: "máy in",
      categoryId: "12",
      brandId: "3",
      isActive: "true",
      page: 4,
    });
  });

  it("ignores invalid values", () => {
    expect(
      readProductFilters({
        categoryId: "0",
        brandId: "-5",
        isActive: "yes",
        page: "0",
      }),
    ).toEqual({
      search: "",
      categoryId: "",
      brandId: "",
      isActive: "",
      page: 1,
    });

    expect(
      readProductFilters({
        categoryId: "1234567890",
        brandId: "abc",
        page: "100000",
      }),
    ).toEqual({
      search: "",
      categoryId: "",
      brandId: "",
      isActive: "",
      page: 1,
    });
  });

  it("ignores repeated query parameters", () => {
    expect(
      readProductFilters({
        search: ["a", "b"],
        categoryId: ["1", "2"],
        brandId: ["3", "4"],
        isActive: ["true", "false"],
        page: ["2", "3"],
      }),
    ).toEqual({
      search: "",
      categoryId: "",
      brandId: "",
      isActive: "",
      page: 1,
    });
  });

  it("caps search at 100 characters", () => {
    const longSearch = "a".repeat(120);
    expect(readProductFilters({ search: longSearch }).search).toBe(
      "a".repeat(100),
    );
  });
});

describe("toQueryString", () => {
  it("returns an empty string for default filters", () => {
    expect(
      toQueryString({
        search: "",
        categoryId: "",
        brandId: "",
        isActive: "",
        page: 1,
      }),
    ).toBe("");
  });

  it("includes only active filters and omits page 1", () => {
    expect(
      toQueryString({
        search: "may in",
        categoryId: "2",
        brandId: "",
        isActive: "false",
        page: 1,
      }),
    ).toBe("?search=may+in&categoryId=2&isActive=false");
  });

  it("round-trips with readProductFilters", () => {
    const cases: ProductFilters[] = [
      { search: "", categoryId: "", brandId: "", isActive: "", page: 1 },
      {
        search: "XP-Q200",
        categoryId: "10",
        brandId: "4",
        isActive: "true",
        page: 3,
      },
      { search: "", categoryId: "", brandId: "1", isActive: "false", page: 2 },
    ];

    for (const filters of cases) {
      const query = toQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readProductFilters(parsed)).toEqual(filters);
    }
  });
});
