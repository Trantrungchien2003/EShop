import { describe, expect, it } from "vitest";

import {
  readOrderFilters,
  toOrderApiQueryString,
  toOrderQueryString,
  type OrderFilters,
} from "./order-filters";

describe("readOrderFilters", () => {
  it("returns defaults when params are empty", () => {
    expect(readOrderFilters({})).toEqual({
      status: "",
      paymentStatus: "",
      search: "",
      page: 1,
    });
  });

  it("reads and trims valid values", () => {
    expect(
      readOrderFilters({
        status: " confirmed ",
        paymentStatus: " paid ",
        search: "  ORD-2026  ",
        page: "3",
      }),
    ).toEqual({
      status: "confirmed",
      paymentStatus: "paid",
      search: "ORD-2026",
      page: 3,
    });
  });

  it("ignores invalid statuses, payment statuses, and page numbers", () => {
    expect(
      readOrderFilters({
        status: "unknown",
        paymentStatus: "refunded",
        page: "0",
      }),
    ).toEqual({
      status: "",
      paymentStatus: "",
      search: "",
      page: 1,
    });

    expect(
      readOrderFilters({
        status: "NEW",
        paymentStatus: "PAID",
        page: "100000",
      }),
    ).toEqual({
      status: "",
      paymentStatus: "",
      search: "",
      page: 1,
    });
  });

  it("ignores repeated query parameters", () => {
    expect(
      readOrderFilters({
        status: ["new", "confirmed"],
        paymentStatus: ["paid", "unpaid"],
        search: ["a", "b"],
        page: ["2", "3"],
      }),
    ).toEqual({
      status: "",
      paymentStatus: "",
      search: "",
      page: 1,
    });
  });

  it("caps search length at 100 characters", () => {
    const longSearch = "x".repeat(130);
    expect(readOrderFilters({ search: longSearch }).search).toBe(
      "x".repeat(100),
    );
  });
});

describe("toOrderQueryString", () => {
  it("omits empty filters and page 1", () => {
    expect(
      toOrderQueryString({
        status: "",
        paymentStatus: "",
        search: "",
        page: 1,
      }),
    ).toBe("");
  });

  it("round-trips with readOrderFilters", () => {
    const cases: OrderFilters[] = [
      { status: "", paymentStatus: "", search: "", page: 1 },
      { status: "new", paymentStatus: "unpaid", search: "0901234567", page: 2 },
      { status: "completed", paymentStatus: "paid", search: "Minh", page: 1 },
    ];

    for (const filters of cases) {
      const query = toOrderQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readOrderFilters(parsed)).toEqual(filters);
    }
  });
});

describe("toOrderApiQueryString", () => {
  it("always includes page and pageSize=20", () => {
    expect(
      toOrderApiQueryString({
        status: "",
        paymentStatus: "",
        search: "",
        page: 1,
      }),
    ).toBe("?page=1&pageSize=20");

    expect(
      toOrderApiQueryString({
        status: "confirmed",
        paymentStatus: "unpaid",
        search: "Nguyen",
        page: 2,
      }),
    ).toBe(
      "?search=Nguyen&status=confirmed&paymentStatus=unpaid&page=2&pageSize=20",
    );
  });
});
