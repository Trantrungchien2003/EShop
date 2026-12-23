import { describe, expect, it } from "vitest";

import {
  readDiscountCodeFilters,
  toQueryString,
  type DiscountCodeFilters,
} from "./discount-code-filters";

describe("readDiscountCodeFilters", () => {
  it("returns defaults when params are missing", () => {
    expect(readDiscountCodeFilters({})).toEqual({
      search: "",
      status: "",
      page: 1,
    });
  });

  it("reads and trims valid values for every supported status", () => {
    const statuses = [
      "upcoming",
      "running",
      "ended",
      "inactive",
      "usedUp",
    ] as const;

    for (const status of statuses) {
      expect(
        readDiscountCodeFilters({
          search: "  tet10  ",
          status: ` ${status} `,
          page: "3",
        }),
      ).toEqual({
        search: "tet10",
        status,
        page: 3,
      });
    }
  });

  it("ignores invalid status and page values", () => {
    expect(
      readDiscountCodeFilters({
        status: "RUNNING",
        page: "0",
      }),
    ).toEqual({
      search: "",
      status: "",
      page: 1,
    });

    expect(
      readDiscountCodeFilters({
        status: "expired",
        page: "100000",
      }),
    ).toEqual({
      search: "",
      status: "",
      page: 1,
    });
  });

  it("ignores repeated query parameters and caps search at 100 characters", () => {
    expect(
      readDiscountCodeFilters({
        search: ["A", "B"],
        status: ["running", "ended"],
        page: ["2", "3"],
      }),
    ).toEqual({
      search: "",
      status: "",
      page: 1,
    });

    const longSearch = "A".repeat(140);
    expect(readDiscountCodeFilters({ search: longSearch }).search).toBe(
      "A".repeat(100),
    );
  });
});

describe("toQueryString", () => {
  it("omits empty filters and page 1", () => {
    expect(toQueryString({ search: "", status: "", page: 1 })).toBe("");
  });

  it("round-trips with readDiscountCodeFilters", () => {
    const cases: DiscountCodeFilters[] = [
      { search: "", status: "", page: 1 },
      { search: "TET2027", status: "running", page: 2 },
      { search: "", status: "usedUp", page: 1 },
      { search: "POS", status: "inactive", page: 4 },
    ];

    for (const filters of cases) {
      const query = toQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readDiscountCodeFilters(parsed)).toEqual(filters);
    }
  });
});
