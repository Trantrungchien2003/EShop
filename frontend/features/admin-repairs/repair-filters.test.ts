import { describe, expect, it } from "vitest";

import {
  ALL_REPAIR_STATUSES,
  readRepairFilters,
  REPAIRS_PAGE_SIZE,
  toRepairApiQueryString,
  toRepairQueryString,
  type RepairFilters,
} from "./repair-filters";
import {
  formatRepairActor,
  getRepairLanguageLabel,
  getRepairStatusLabel,
  requiresRepairStatusNote,
} from "./repair-labels";

describe("readRepairFilters", () => {
  it("returns defaults when params are missing", () => {
    expect(readRepairFilters({})).toEqual({
      search: "",
      status: "",
      page: 1,
    });
  });

  it("reads valid search, status, and page values", () => {
    expect(
      readRepairFilters({
        search: "  RP261223  ",
        status: " repairing ",
        page: " 2 ",
      }),
    ).toEqual({
      search: "RP261223",
      status: "repairing",
      page: 2,
    });
  });

  it("ignores invalid status, page, and repeated parameters", () => {
    expect(
      readRepairFilters({
        search: ["a", "b"],
        status: "unknownStatus",
        page: "0",
      }),
    ).toEqual({
      search: "",
      status: "",
      page: 1,
    });

    expect(readRepairFilters({ status: ["received", "ready"] })).toEqual({
      search: "",
      status: "",
      page: 1,
    });

    expect(readRepairFilters({ search: "x".repeat(150) }).search).toHaveLength(
      100,
    );
  });
});

describe("toRepairQueryString & toRepairApiQueryString", () => {
  it("omits defaults and round-trips with readRepairFilters", () => {
    expect(toRepairQueryString({ search: "", status: "", page: 1 })).toBe("");

    const cases: RepairFilters[] = [
      { search: "", status: "", page: 1 },
      { search: "0912345678", status: "received", page: 1 },
      { search: "SN-01", status: "ready", page: 3 },
    ];

    for (const filters of cases) {
      const query = toRepairQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readRepairFilters(parsed)).toEqual(filters);
    }
  });

  it("builds API query string with pageSize", () => {
    expect(
      toRepairApiQueryString({ search: "RP1", status: "checking", page: 2 }),
    ).toBe(`?search=RP1&status=checking&page=2&pageSize=${REPAIRS_PAGE_SIZE}`);
  });
});

describe("repair-labels", () => {
  it("provides Vietnamese labels for all 7 statuses and checks required notes", () => {
    for (const status of ALL_REPAIR_STATUSES) {
      expect(getRepairStatusLabel(status).trim().length).toBeGreaterThan(0);
    }

    expect(requiresRepairStatusNote("rejected")).toBe(true);
    expect(requiresRepairStatusNote("cancelled")).toBe(true);
    expect(requiresRepairStatusNote("checking")).toBe(false);
    expect(requiresRepairStatusNote("repairing")).toBe(false);
    expect(requiresRepairStatusNote("ready")).toBe(false);
    expect(requiresRepairStatusNote("returned")).toBe(false);
  });

  it("formats actor and language labels", () => {
    expect(formatRepairActor(null)).toBe("Khách hàng");
    expect(formatRepairActor("   ")).toBe("Khách hàng");
    expect(formatRepairActor("tech@example.com")).toBe("tech@example.com");
    expect(getRepairLanguageLabel("vi")).toBe("Tiếng Việt");
    expect(getRepairLanguageLabel("en")).toBe("Tiếng Anh");
  });
});
