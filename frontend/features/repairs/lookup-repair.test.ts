import { describe, expect, it } from "vitest";

import en from "@/lib/i18n/dictionaries/en.json";
import vi from "@/lib/i18n/dictionaries/vi.json";

import { isRepairStatus, parseRepairLookupResponse } from "./lookup-repair";
import type { RepairStatus } from "./types";

const ALL_STATUSES: readonly RepairStatus[] = [
  "received",
  "checking",
  "repairing",
  "ready",
  "returned",
  "rejected",
  "cancelled",
];

describe("isRepairStatus & dictionary status labels", () => {
  it("accepts all 7 repair statuses and rejects unknown values", () => {
    for (const status of ALL_STATUSES) {
      expect(isRepairStatus(status)).toBe(true);
      expect(vi.repairTracking.statuses[status].trim().length).toBeGreaterThan(
        0,
      );
      expect(en.repairTracking.statuses[status].trim().length).toBeGreaterThan(
        0,
      );
    }

    expect(isRepairStatus("pending")).toBe(false);
    expect(isRepairStatus("RECEIVED")).toBe(false);
    expect(isRepairStatus(null)).toBe(false);
  });
});

describe("parseRepairLookupResponse", () => {
  it("parses a valid 200 repair tracking payload", () => {
    const payload = {
      code: "RP261223K7QF2",
      status: "repairing",
      createdAt: "2026-12-23T02:00:00Z",
      updatedAt: "2026-12-23T05:30:00Z",
      productName: "Máy in hóa đơn Xprinter Q200",
      productText: null,
      serialNumber: "SN-2026-001",
      isUnderWarranty: true,
      history: [
        { status: "received", createdAt: "2026-12-23T02:00:00Z" },
        { status: "checking", createdAt: "2026-12-23T03:00:00Z" },
        { status: "repairing", createdAt: "2026-12-23T05:30:00Z" },
      ],
    };

    expect(parseRepairLookupResponse(200, payload)).toEqual({
      status: "found",
      ticket: payload,
    });
  });

  it("maps 404, 429, malformed 200, and 5xx errors", () => {
    expect(parseRepairLookupResponse(404, null)).toEqual({
      status: "notFound",
    });
    expect(parseRepairLookupResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parseRepairLookupResponse(200, { code: "RP1" })).toEqual({
      status: "failed",
    });
    expect(parseRepairLookupResponse(503, null)).toEqual({ status: "failed" });
  });
});
