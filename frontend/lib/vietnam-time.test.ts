import { describe, expect, it } from "vitest";

import {
  formatVietnamTime,
  formatVietnamTimeForLocale,
  fromVietnamInput,
  toVietnamInput,
} from "./vietnam-time";

describe("formatVietnamTime", () => {
  it("formats a UTC timestamp in Vietnam time (UTC+7)", () => {
    expect(formatVietnamTime("2026-12-21T07:05:00+00:00")).toBe(
      "14:05 21/12/2026",
    );
  });

  it("handles timestamps that cross into the next day in Vietnam time", () => {
    expect(formatVietnamTime("2026-12-31T18:30:00Z")).toBe("01:30 01/01/2027");
  });

  it("preserves timestamps already in +07:00", () => {
    expect(formatVietnamTime("2026-06-05T09:08:00+07:00")).toBe(
      "09:08 05/06/2026",
    );
  });
});

describe("formatVietnamTimeForLocale", () => {
  it("formats Vietnamese and English timestamps in Vietnam time", () => {
    expect(formatVietnamTimeForLocale("2027-03-21T09:00:00Z", "vi")).toBe(
      "16:00 21/03/2027",
    );
    expect(formatVietnamTimeForLocale("2027-03-21T09:00:00Z", "en")).toBe(
      "16:00, 21 Mar 2027",
    );
  });

  it("handles day rollover and fixed English month names", () => {
    expect(formatVietnamTimeForLocale("2026-12-31T18:30:00Z", "en")).toBe(
      "01:30, 1 Jan 2027",
    );
    expect(formatVietnamTimeForLocale("2026-12-31T18:30:00Z", "vi")).toBe(
      "01:30 01/01/2027",
    );

    const expectedMonths = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];
    for (const [index, monthName] of expectedMonths.entries()) {
      const month = String(index + 1).padStart(2, "0");
      expect(
        formatVietnamTimeForLocale(`2027-${month}-15T05:00:00+07:00`, "en"),
      ).toBe(`05:00, 15 ${monthName} 2027`);
    }
  });
});

describe("toVietnamInput", () => {
  it("formats a UTC timestamp for datetime-local in Vietnam time", () => {
    expect(toVietnamInput("2026-12-21T07:05:00+00:00")).toBe(
      "2026-12-21T14:05",
    );
  });

  it("handles timestamps that cross into the next day", () => {
    expect(toVietnamInput("2026-12-31T18:30:00Z")).toBe("2027-01-01T01:30");
  });
});

describe("fromVietnamInput", () => {
  it("appends seconds and +07:00 offset to a datetime-local value", () => {
    expect(fromVietnamInput("2026-12-21T14:05")).toBe(
      "2026-12-21T14:05:00+07:00",
    );
  });

  it("round-trips with toVietnamInput across a day boundary", () => {
    const input = toVietnamInput("2026-12-31T18:30:00Z");
    const iso = fromVietnamInput(input);
    expect(iso).toBe("2027-01-01T01:30:00+07:00");
    expect(Date.parse(iso)).toBe(Date.parse("2026-12-31T18:30:00Z"));
  });
});
