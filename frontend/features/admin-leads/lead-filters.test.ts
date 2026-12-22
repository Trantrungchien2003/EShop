import { describe, expect, it } from "vitest";

import {
  readLeadFilters,
  toLeadApiQueryString,
  toLeadQueryString,
  type LeadFilters,
} from "./lead-filters";

describe("readLeadFilters", () => {
  it("returns defaults when params are empty", () => {
    expect(readLeadFilters({})).toEqual({
      status: "",
      assignedToId: "",
      search: "",
      page: 1,
    });
  });

  it("reads and trims valid values", () => {
    expect(
      readLeadFilters({
        status: " contacted ",
        assignedToId: " 12 ",
        search: "  Xprinter  ",
        page: "2",
      }),
    ).toEqual({
      status: "contacted",
      assignedToId: "12",
      search: "Xprinter",
      page: 2,
    });
  });

  it("ignores invalid statuses, assignee ids, and pages", () => {
    expect(
      readLeadFilters({
        status: "open",
        assignedToId: "0",
        page: "-1",
      }),
    ).toEqual({
      status: "",
      assignedToId: "",
      search: "",
      page: 1,
    });

    expect(
      readLeadFilters({
        status: "NEW",
        assignedToId: "abc",
        page: "100000",
      }),
    ).toEqual({
      status: "",
      assignedToId: "",
      search: "",
      page: 1,
    });
  });

  it("ignores repeated query parameters", () => {
    expect(
      readLeadFilters({
        status: ["new", "closed"],
        assignedToId: ["1", "2"],
        search: ["a", "b"],
        page: ["2", "3"],
      }),
    ).toEqual({
      status: "",
      assignedToId: "",
      search: "",
      page: 1,
    });
  });

  it("caps search at 100 characters", () => {
    const longSearch = "q".repeat(150);
    expect(readLeadFilters({ search: longSearch }).search).toBe(
      "q".repeat(100),
    );
  });
});

describe("toLeadQueryString", () => {
  it("omits empty values and page 1", () => {
    expect(
      toLeadQueryString({ status: "", assignedToId: "", search: "", page: 1 }),
    ).toBe("");
  });

  it("round-trips with readLeadFilters", () => {
    const cases: LeadFilters[] = [
      { status: "", assignedToId: "", search: "", page: 1 },
      { status: "new", assignedToId: "5", search: "0909", page: 2 },
      { status: "converted", assignedToId: "", search: "POS", page: 1 },
    ];

    for (const filters of cases) {
      const query = toLeadQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readLeadFilters(parsed)).toEqual(filters);
    }
  });
});

describe("toLeadApiQueryString", () => {
  it("always includes page and pageSize=20", () => {
    expect(
      toLeadApiQueryString({
        status: "",
        assignedToId: "",
        search: "",
        page: 1,
      }),
    ).toBe("?page=1&pageSize=20");

    expect(
      toLeadApiQueryString({
        status: "contacted",
        assignedToId: "7",
        search: "An",
        page: 3,
      }),
    ).toBe("?search=An&status=contacted&assignedToId=7&page=3&pageSize=20");
  });
});
