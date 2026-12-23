import { describe, expect, it } from "vitest";

import {
  MAX_REPAIR_NOTE_LENGTH,
  OUTDATED_REPAIR_MESSAGE,
  readRepairActionErrors,
  validateRepairStaffNote,
  validateRepairStatusNote,
} from "./repair-validation";

describe("validateRepairStatusNote", () => {
  it("requires a non-empty note for rejected and cancelled", () => {
    expect(validateRepairStatusNote("rejected", "   ").ok).toBe(false);
    expect(validateRepairStatusNote("cancelled", "").ok).toBe(false);
    expect(validateRepairStatusNote("rejected", "  Hết linh kiện  ")).toEqual({
      ok: true,
      value: "Hết linh kiện",
    });
  });

  it("allows empty note for non-reject statuses and enforces max length", () => {
    expect(validateRepairStatusNote("checking", "")).toEqual({
      ok: true,
      value: null,
    });
    expect(validateRepairStatusNote("ready", "  Đã thay đầu in  ")).toEqual({
      ok: true,
      value: "Đã thay đầu in",
    });
    expect(
      validateRepairStatusNote(
        "repairing",
        "a".repeat(MAX_REPAIR_NOTE_LENGTH + 1),
      ).ok,
    ).toBe(false);
  });
});

describe("validateRepairStaffNote", () => {
  it("allows empty string (clears note) and rejects text over 2,000 characters", () => {
    expect(validateRepairStaffNote("   ")).toEqual({ ok: true, value: null });
    expect(validateRepairStaffNote("  Hẹn khách thứ 5  ")).toEqual({
      ok: true,
      value: "Hẹn khách thứ 5",
    });
    expect(
      validateRepairStaffNote("a".repeat(MAX_REPAIR_NOTE_LENGTH + 1)).ok,
    ).toBe(false);
  });
});

describe("readRepairActionErrors", () => {
  it("marks 412 responses as outdated with the refresh message", () => {
    expect(readRepairActionErrors({ status: "outdated" })).toEqual({
      general: OUTDATED_REPAIR_MESSAGE,
      outdated: true,
      fields: {},
    });
  });

  it("maps 400 status, note, and staffNote errors", () => {
    expect(
      readRepairActionErrors(
        {
          status: "invalid",
          fields: ["note"],
          errors: { note: ["Required"] },
        },
        { targetStatus: "rejected" },
      ),
    ).toEqual({
      general: null,
      outdated: false,
      fields: { note: "Vui lòng nhập lý do (tối đa 2.000 ký tự)." },
    });

    expect(
      readRepairActionErrors({
        status: "invalid",
        fields: ["status"],
        errors: { Status: ["Not allowed"] },
      }),
    ).toEqual({
      general: "Không thể chuyển sang trạng thái này.",
      outdated: false,
      fields: { status: "Không thể chuyển sang trạng thái này." },
    });

    expect(
      readRepairActionErrors({
        status: "invalid",
        fields: ["staffNote"],
        errors: { staffNote: ["Too long"] },
      }),
    ).toEqual({
      general: null,
      outdated: false,
      fields: { staffNote: "Ghi chú nội bộ tối đa 2.000 ký tự." },
    });
  });
});
