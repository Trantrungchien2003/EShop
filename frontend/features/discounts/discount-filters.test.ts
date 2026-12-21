import { describe, expect, it } from "vitest";

import {
  readDiscountFilters,
  toApiQueryString,
  toQueryString,
  type DiscountFilters,
} from "./discount-filters";

describe("readDiscountFilters", () => {
  it("returns defaults when params are missing", () => {
    expect(readDiscountFilters({})).toEqual({
      status: "running",
      search: "",
      page: 1,
    });
  });

  it("reads and trims valid values", () => {
    expect(
      readDiscountFilters({
        status: " upcoming ",
        search: "  máy in  ",
        page: "3",
      }),
    ).toEqual({
      status: "upcoming",
      search: "máy in",
      page: 3,
    });
  });

  it("ignores invalid values", () => {
    expect(
      readDiscountFilters({
        status: "active",
        page: "0",
      }),
    ).toEqual({
      status: "running",
      search: "",
      page: 1,
    });

    expect(
      readDiscountFilters({
        status: "RUNNING",
        page: "100000",
      }),
    ).toEqual({
      status: "running",
      search: "",
      page: 1,
    });
  });

  it("ignores repeated query parameters", () => {
    expect(
      readDiscountFilters({
        status: ["upcoming", "ended"],
        search: ["a", "b"],
        page: ["2", "3"],
      }),
    ).toEqual({
      status: "running",
      search: "",
      page: 1,
    });
  });

  it("caps search at 100 characters", () => {
    const longSearch = "a".repeat(120);
    expect(readDiscountFilters({ search: longSearch }).search).toBe(
      "a".repeat(100),
    );
  });
});

describe("toQueryString", () => {
  it("omits default status and page 1", () => {
    expect(toQueryString({ status: "running", search: "", page: 1 })).toBe("");
  });

  it("includes non-default status, search, and page", () => {
    expect(toQueryString({ status: "ended", search: "may in", page: 2 })).toBe(
      "?status=ended&search=may+in&page=2",
    );
  });

  it("round-trips with readDiscountFilters", () => {
    const cases: DiscountFilters[] = [
      { status: "running", search: "", page: 1 },
      { status: "upcoming", search: "XP-Q200", page: 3 },
      { status: "ended", search: "", page: 2 },
    ];

    for (const filters of cases) {
      const query = toQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readDiscountFilters(parsed)).toEqual(filters);
    }
  });
});

describe("toApiQueryString", () => {
  it("always includes status even when it is the default", () => {
    expect(toApiQueryString({ status: "running", search: "", page: 1 })).toBe(
      "?status=running",
    );
    expect(
      toApiQueryString({ status: "upcoming", search: "may in", page: 2 }),
    ).toBe("?status=upcoming&search=may+in&page=2");
  });
});
