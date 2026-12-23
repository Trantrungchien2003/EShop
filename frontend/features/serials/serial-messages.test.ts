import { describe, expect, it } from "vitest";

import { MAX_SERIAL_BATCH } from "@/lib/serial-numbers";

import {
  getSerialStatusLabel,
  readAssignSerialsError,
  SERIAL_STATUS_LABELS,
  validateSerialAssignment,
} from "./serial-messages";
import type { SerialStatus } from "./types";

describe("serial status labels", () => {
  it.each<[SerialStatus, string]>([
    ["inStock", "Trong kho"],
    ["sold", "Đã bán"],
    ["removed", "Đã xuất khỏi kho"],
  ])("maps %s to %s", (status, label) => {
    expect(getSerialStatusLabel(status)).toBe(label);
    expect(SERIAL_STATUS_LABELS[status]).toBe(label);
  });
});

describe("validateSerialAssignment", () => {
  it("allows empty list (to clear serials) and partial lists up to maxQuantity", () => {
    expect(
      validateSerialAssignment({ serialText: "  \n ", maxQuantity: 3 }),
    ).toEqual({ ok: true, serialNumbers: [] });

    expect(
      validateSerialAssignment({
        serialText: " sn-001 \r\n SN-002 ",
        maxQuantity: 3,
      }),
    ).toEqual({ ok: true, serialNumbers: ["SN-001", "SN-002"] });
  });

  it("rejects invalid format, duplicates, and lists exceeding quantity", () => {
    const invalid = validateSerialAssignment({
      serialText: "SN-001\nBAD SERIAL",
      maxQuantity: 3,
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.error).toContain("BAD SERIAL");
    }

    const duplicate = validateSerialAssignment({
      serialText: "sn-001\nSN-001",
      maxQuantity: 3,
    });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.error).toContain("SN-001");
    }

    const tooMany = validateSerialAssignment({
      serialText: "SN-001\nSN-002\nSN-003",
      maxQuantity: 2,
    });
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) {
      expect(tooMany.error).toContain("2");
      expect(tooMany.error).toContain("3");
    }
  });

  it("allows assigning more than 500 serials when line quantity permits", () => {
    const count = MAX_SERIAL_BATCH + 5;
    const serials = Array.from(
      { length: count },
      (_, index) => `SN-${index + 1}`,
    );

    const valid = validateSerialAssignment({
      serialText: serials.join("\n"),
      maxQuantity: count,
    });
    expect(valid).toEqual({ ok: true, serialNumbers: serials });

    const exceeded = validateSerialAssignment({
      serialText: serials.join("\n"),
      maxQuantity: count - 1,
    });
    expect(exceeded.ok).toBe(false);
  });
});

describe("readAssignSerialsError", () => {
  it("maps 400 errors.serialNumbers to fieldError", () => {
    const mapped = readAssignSerialsError({
      status: "invalid",
      fields: ["serialNumbers"],
      errors: { serialNumbers: ["Too many serials"] },
    });
    expect(mapped.fieldError).toBeTruthy();
    expect(mapped.generalError).toBeNull();
    expect(mapped.shouldRefresh).toBe(false);
  });

  it("maps 409 orderNotConfirmed to generalError with refresh", () => {
    const mapped = readAssignSerialsError({
      status: "conflict",
      reason: "orderNotConfirmed",
      data: { reason: "orderNotConfirmed" },
    });
    expect(mapped.fieldError).toBeNull();
    expect(mapped.generalError).toContain("Đã xác nhận");
    expect(mapped.shouldRefresh).toBe(true);
  });

  it("maps 409 serialsNotInStock listing invalid serials", () => {
    const mapped = readAssignSerialsError({
      status: "conflict",
      reason: "serialsNotInStock",
      data: {
        reason: "serialsNotInStock",
        serialNumbers: ["sn-10", "SN-11"],
      },
    });
    expect(mapped.generalError).toBeNull();
    expect(mapped.fieldError).toContain("SN-10, SN-11");
    expect(mapped.shouldRefresh).toBe(false);
  });

  it("maps 412 outdated to generalError with refresh", () => {
    const mapped = readAssignSerialsError({ status: "outdated" });
    expect(mapped.fieldError).toBeNull();
    expect(mapped.generalError).toBe(
      "Đơn vừa được người khác cập nhật. Danh sách serial đã được tải lại, hãy kiểm tra rồi lưu lại.",
    );
    expect(mapped.shouldRefresh).toBe(true);
  });
});
