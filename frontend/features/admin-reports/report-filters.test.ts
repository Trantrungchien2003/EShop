import { describe, expect, it } from "vitest";

import {
  formatVietnameseDate,
  getReportPresets,
  getVietnamToday,
  MAX_REPORT_DAYS,
  readReportFilters,
  REPORTS_PATH,
  toReportQueryString,
} from "./report-filters";

describe("report-filters constants", () => {
  it("exposes expected path and max days", () => {
    expect(REPORTS_PATH).toBe("/admin/reports");
    expect(MAX_REPORT_DAYS).toBe(366);
  });
});

describe("readReportFilters", () => {
  it("returns empty range when params are missing or partial", () => {
    expect(readReportFilters({})).toEqual({ from: "", to: "" });
    expect(readReportFilters({ from: "2024-03-01" })).toEqual({
      from: "",
      to: "",
    });
    expect(readReportFilters({ to: "2024-03-31" })).toEqual({
      from: "",
      to: "",
    });
  });

  it("accepts a valid date range and trims whitespace", () => {
    expect(
      readReportFilters({ from: " 2024-03-01 ", to: " 2024-03-31 " }),
    ).toEqual({
      from: "2024-03-01",
      to: "2024-03-31",
    });
    expect(readReportFilters({ from: "2024-02-29", to: "2024-02-29" })).toEqual(
      {
        from: "2024-02-29",
        to: "2024-02-29",
      },
    );
  });

  it("rejects impossible calendar dates and malformed strings", () => {
    expect(readReportFilters({ from: "2024-02-30", to: "2024-03-01" })).toEqual(
      { from: "", to: "" },
    );
    expect(readReportFilters({ from: "2023-02-29", to: "2023-03-01" })).toEqual(
      { from: "", to: "" },
    );
    expect(readReportFilters({ from: "2024-13-01", to: "2024-13-05" })).toEqual(
      { from: "", to: "" },
    );
    expect(readReportFilters({ from: "01/03/2024", to: "31/03/2024" })).toEqual(
      { from: "", to: "" },
    );
  });

  it("rejects ranges where from is after to", () => {
    expect(readReportFilters({ from: "2024-03-31", to: "2024-03-01" })).toEqual(
      { from: "", to: "" },
    );
  });

  it("accepts 366 days and rejects 367 days", () => {
    expect(readReportFilters({ from: "2024-01-01", to: "2024-12-31" })).toEqual(
      {
        from: "2024-01-01",
        to: "2024-12-31",
      },
    );
    expect(readReportFilters({ from: "2024-01-01", to: "2025-01-01" })).toEqual(
      { from: "", to: "" },
    );
  });

  it("ignores array query parameters", () => {
    expect(
      readReportFilters({
        from: ["2024-03-01", "2024-03-02"],
        to: "2024-03-31",
      }),
    ).toEqual({ from: "", to: "" });
    expect(
      readReportFilters({
        from: "2024-03-01",
        to: ["2024-03-30", "2024-03-31"],
      }),
    ).toEqual({ from: "", to: "" });
  });
});

describe("toReportQueryString", () => {
  it("returns empty string when either bound is empty", () => {
    expect(toReportQueryString({ from: "", to: "" })).toBe("");
    expect(toReportQueryString({ from: "2024-03-01", to: "" })).toBe("");
    expect(toReportQueryString({ from: "", to: "2024-03-31" })).toBe("");
  });

  it("formats query string when both bounds are provided", () => {
    expect(toReportQueryString({ from: "2024-03-01", to: "2024-03-31" })).toBe(
      "?from=2024-03-01&to=2024-03-31",
    );
  });
});

describe("getVietnamToday", () => {
  it("converts UTC instants to Vietnam date (UTC+7)", () => {
    expect(getVietnamToday(new Date("2024-03-01T17:30:00Z"))).toBe(
      "2024-03-02",
    );
    expect(getVietnamToday(new Date("2024-03-01T16:59:59Z"))).toBe(
      "2024-03-01",
    );
    expect(getVietnamToday(new Date("2024-12-31T17:00:00Z"))).toBe(
      "2025-01-01",
    );
  });
});

describe("getReportPresets", () => {
  it("computes presets in a leap year (2024-03-15)", () => {
    expect(getReportPresets("2024-03-15")).toEqual([
      {
        key: "last7Days",
        label: "7 ngày qua",
        from: "2024-03-09",
        to: "2024-03-15",
      },
      {
        key: "last30Days",
        label: "30 ngày qua",
        from: "2024-02-15",
        to: "2024-03-15",
      },
      {
        key: "thisMonth",
        label: "Tháng này",
        from: "2024-03-01",
        to: "2024-03-15",
      },
      {
        key: "lastMonth",
        label: "Tháng trước",
        from: "2024-02-01",
        to: "2024-02-29",
      },
    ]);
  });

  it("computes presets across a year boundary (2025-01-03)", () => {
    expect(getReportPresets("2025-01-03")).toEqual([
      {
        key: "last7Days",
        label: "7 ngày qua",
        from: "2024-12-28",
        to: "2025-01-03",
      },
      {
        key: "last30Days",
        label: "30 ngày qua",
        from: "2024-12-05",
        to: "2025-01-03",
      },
      {
        key: "thisMonth",
        label: "Tháng này",
        from: "2025-01-01",
        to: "2025-01-03",
      },
      {
        key: "lastMonth",
        label: "Tháng trước",
        from: "2024-12-01",
        to: "2024-12-31",
      },
    ]);
  });
});

describe("formatVietnameseDate", () => {
  it("formats YYYY-MM-DD as dd/MM/yyyy", () => {
    expect(formatVietnameseDate("2024-03-05")).toBe("05/03/2024");
  });
});
