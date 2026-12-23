import { describe, expect, it } from "vitest";

import { isValidSerialNumber, MAX_SERIAL_LENGTH } from "@/lib/serial-numbers";

import {
  PENDING_SERIAL_ORDERS_PAGE_SIZE,
  readPendingSerialOrdersPage,
  readSerialLookupQuery,
  toPendingSerialOrdersApiQueryString,
  toPendingSerialOrdersQueryString,
  toSerialLookupQueryString,
} from "./serial-filters";

describe("readPendingSerialOrdersPage", () => {
  it("returns 1 when page is missing or invalid", () => {
    expect(readPendingSerialOrdersPage({})).toBe(1);
    for (const invalid of ["", "   ", "0", "-3", "1.5", "abc", "100000"]) {
      expect(readPendingSerialOrdersPage({ page: invalid })).toBe(1);
    }
    expect(readPendingSerialOrdersPage({ page: ["2", "3"] })).toBe(1);
  });

  it("reads valid positive page numbers", () => {
    expect(readPendingSerialOrdersPage({ page: "1" })).toBe(1);
    expect(readPendingSerialOrdersPage({ page: " 7 " })).toBe(7);
    expect(readPendingSerialOrdersPage({ page: "99999" })).toBe(99999);
  });
});

describe("pending serial orders query strings", () => {
  it("omits page 1 and formats higher pages", () => {
    expect(toPendingSerialOrdersQueryString(1)).toBe("");
    expect(toPendingSerialOrdersQueryString(0)).toBe("");
    expect(toPendingSerialOrdersQueryString(3)).toBe("?page=3");
  });

  it("builds API query string with page and pageSize", () => {
    expect(toPendingSerialOrdersApiQueryString(2)).toBe(
      `?page=2&pageSize=${PENDING_SERIAL_ORDERS_PAGE_SIZE}`,
    );
  });
});

describe("serial lookup query helpers", () => {
  it("normalizes ?q= from the address bar without truncating overlong values", () => {
    expect(readSerialLookupQuery({})).toBe("");
    expect(readSerialLookupQuery({ q: "   " })).toBe("");
    expect(readSerialLookupQuery({ q: ["sn-1", "sn-2"] })).toBe("");
    expect(readSerialLookupQuery({ q: "  sn-001/a  " })).toBe("SN-001/A");

    const overlong = "a".repeat(MAX_SERIAL_LENGTH + 20);
    const parsed = readSerialLookupQuery({ q: overlong });
    expect(parsed).toBe("A".repeat(MAX_SERIAL_LENGTH + 20));
    expect(isValidSerialNumber(parsed)).toBe(false);
  });

  it("builds query string for /admin/serials without truncating and omits empty values", () => {
    expect(toSerialLookupQueryString("")).toBe("");
    expect(toSerialLookupQueryString("   ")).toBe("");
    expect(toSerialLookupQueryString(" sn-001 ")).toBe("?q=SN-001");
    const overlong = "a".repeat(MAX_SERIAL_LENGTH + 5);
    expect(toSerialLookupQueryString(overlong)).toBe(
      `?q=${"A".repeat(MAX_SERIAL_LENGTH + 5)}`,
    );
  });
});
