import { describe, expect, it } from "vitest";

import { MAX_SERIAL_BATCH } from "@/lib/serial-numbers";

import {
  MAX_LOW_STOCK_LEVEL,
  MAX_STOCK_NOTE_LENGTH,
  MAX_STOCK_QUANTITY,
  readLowStockLevelErrors,
  readStockMutationErrors,
  validateLowStockLevel,
  validateSerialStockReceipt,
  validateSerialStockRemoval,
  validateStockReceipt,
  validateStockRemoval,
} from "./stock-validation";

describe("validateStockReceipt", () => {
  it("accepts a positive integer quantity with optional note", () => {
    expect(validateStockReceipt({ quantity: "10", note: "" })).toEqual({
      ok: true,
      value: { quantity: 10, note: null },
    });

    expect(
      validateStockReceipt({
        quantity: " 25 ",
        note: "  Nhập lô tháng 12  ",
      }),
    ).toEqual({
      ok: true,
      value: { quantity: 25, note: "Nhập lô tháng 12" },
    });
  });

  it("rejects missing, non-integer, non-positive, or out-of-range quantities", () => {
    for (const quantity of [
      "",
      "   ",
      "0",
      "-3",
      "2.5",
      "abc",
      String(MAX_STOCK_QUANTITY + 1),
    ]) {
      const result = validateStockReceipt({ quantity, note: "" });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.quantity).toBeDefined();
      }
    }
  });

  it("rejects notes longer than 500 characters", () => {
    const result = validateStockReceipt({
      quantity: "5",
      note: "a".repeat(MAX_STOCK_NOTE_LENGTH + 1),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.note).toBeDefined();
    }
  });
});

describe("validateStockRemoval", () => {
  it("accepts standard reasons without a note", () => {
    for (const reason of ["damaged", "lost", "returnedToSupplier"] as const) {
      expect(
        validateStockRemoval({ quantity: "2", reason, note: "   " }),
      ).toEqual({
        ok: true,
        value: { quantity: 2, reason, note: null },
      });
    }
  });

  it("requires a non-empty note when reason is other", () => {
    const missingNote = validateStockRemoval({
      quantity: "2",
      reason: "other",
      note: "   ",
    });
    expect(missingNote.ok).toBe(false);
    if (!missingNote.ok) {
      expect(missingNote.errors.note).toBe(
        "Vui lòng nhập ghi chú khi chọn lý do Khác.",
      );
      expect(missingNote.errors.quantity).toBeUndefined();
      expect(missingNote.errors.reason).toBeUndefined();
    }

    expect(
      validateStockRemoval({
        quantity: "2",
        reason: "other",
        note: "  Xuất làm hàng mẫu  ",
      }),
    ).toEqual({
      ok: true,
      value: { quantity: 2, reason: "other", note: "Xuất làm hàng mẫu" },
    });
  });

  it("rejects missing or invalid reasons", () => {
    for (const reason of ["", "expired", "sale"]) {
      const result = validateStockRemoval({
        quantity: "1",
        reason,
        note: "Ghi chú",
      });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.errors.reason).toBe("Vui lòng chọn lý do xuất kho.");
      }
    }
  });

  it("rejects invalid quantities and overly long notes", () => {
    const result = validateStockRemoval({
      quantity: "0",
      reason: "damaged",
      note: "x".repeat(MAX_STOCK_NOTE_LENGTH + 1),
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.quantity).toBeDefined();
      expect(result.errors.note).toBeDefined();
    }
  });
});

describe("readStockMutationErrors", () => {
  it("formats 409 notEnoughStock with the remaining stock count", () => {
    expect(
      readStockMutationErrors({
        status: "conflict",
        reason: "notEnoughStock",
        data: { reason: "notEnoughStock", stock: 3 },
      }),
    ).toEqual({
      general: null,
      fields: { quantity: "Chỉ còn 3 sản phẩm trong kho." },
    });

    expect(
      readStockMutationErrors({
        status: "conflict",
        reason: "notEnoughStock",
        data: { reason: "notEnoughStock", stock: 0 },
      }),
    ).toEqual({
      general: null,
      fields: { quantity: "Chỉ còn 0 sản phẩm trong kho." },
    });
  });

  it("maps 400 validation errors to matching form fields", () => {
    expect(
      readStockMutationErrors(
        {
          status: "invalid",
          fields: ["note"],
          errors: { note: ["Note is required."] },
        },
        { requireNote: true },
      ),
    ).toEqual({
      general: null,
      fields: {
        note: "Vui lòng nhập ghi chú khi chọn lý do Khác (tối đa 500 ký tự).",
      },
    });

    expect(
      readStockMutationErrors({
        status: "invalid",
        fields: ["Quantity", "Reason"],
        errors: {
          Quantity: ["Invalid"],
          Reason: ["Invalid"],
        },
      }),
    ).toEqual({
      general: null,
      fields: {
        quantity:
          "Số lượng phải là số nguyên từ 1 đến 100.000, và tồn sau khi nhập không quá 1.000.000.",
        reason: "Vui lòng chọn lý do xuất kho hợp lệ.",
      },
    });
  });

  it("returns general error messages for notFound and other failures", () => {
    expect(readStockMutationErrors({ status: "notFound" })).toEqual({
      general: "Sản phẩm không còn tồn tại.",
      fields: {},
    });

    expect(readStockMutationErrors({ status: "signedOut" }).general).toContain(
      "Phiên đăng nhập",
    );
  });

  it("formats 409 serialsTaken and serialsNotInStock conflicts with serial lists", () => {
    expect(
      readStockMutationErrors({
        status: "conflict",
        reason: "serialsTaken",
        data: {
          reason: "serialsTaken",
          serialNumbers: ["sn-001", "SN-002"],
        },
      }),
    ).toEqual({
      general: null,
      fields: {
        serialNumbers:
          "Các số serial sau đã có trong cửa hàng: SN-001, SN-002.",
      },
    });

    const notInStock = readStockMutationErrors({
      status: "conflict",
      reason: "serialsNotInStock",
      data: {
        reason: "serialsNotInStock",
        serialNumbers: ["SN-009"],
      },
    });
    expect(notInStock.general).toBeNull();
    expect(notInStock.fields.serialNumbers).toContain("SN-009");
    expect(notInStock.fields.serialNumbers).toContain("không còn trong kho");
  });

  it("maps 400 serialNumbers validation errors", () => {
    const result = readStockMutationErrors({
      status: "invalid",
      fields: ["serialNumbers"],
      errors: { serialNumbers: ["Invalid serials"] },
    });
    expect(result.general).toBeNull();
    expect(result.fields.serialNumbers).toContain("500");
  });

  it("maps 409 notEnoughStock and 400 quantity errors onto serialNumbers when tracksSerials is true", () => {
    expect(
      readStockMutationErrors(
        {
          status: "conflict",
          reason: "notEnoughStock",
          data: { reason: "notEnoughStock", stock: 2 },
        },
        { tracksSerials: true },
      ),
    ).toEqual({
      general: null,
      fields: {
        serialNumbers:
          "Chỉ còn 2 sản phẩm trong kho. Một số serial đang được giữ cho đơn đã xác nhận nhưng chưa gán.",
      },
    });

    expect(
      readStockMutationErrors(
        {
          status: "conflict",
          reason: "notEnoughStock",
          data: { reason: "notEnoughStock" },
        },
        { tracksSerials: true },
      ),
    ).toEqual({
      general: null,
      fields: {
        serialNumbers:
          "Không đủ tồn kho để xuất. Một số serial đang được giữ cho đơn đã xác nhận nhưng chưa gán.",
      },
    });

    const maxStockError = readStockMutationErrors(
      {
        status: "invalid",
        fields: ["quantity"],
        errors: { quantity: ["Stock cannot exceed 1,000,000."] },
      },
      { tracksSerials: true },
    );
    expect(maxStockError.general).toBeNull();
    expect(maxStockError.fields.quantity).toBeUndefined();
    expect(maxStockError.fields.serialNumbers).toContain("1.000.000");

    const combined = readStockMutationErrors(
      {
        status: "invalid",
        fields: ["quantity", "serialNumbers"],
        errors: {
          quantity: ["Stock cannot exceed 1,000,000."],
          serialNumbers: ["Invalid serials"],
        },
      },
      { tracksSerials: true },
    );
    expect(combined.fields.serialNumbers).toContain("500");
    expect(combined.general).toContain("1.000.000");
  });
});

describe("validateSerialStockReceipt", () => {
  it("normalizes valid lines and counts quantity automatically", () => {
    expect(
      validateSerialStockReceipt({
        serialText: "\n  sn-001 \r\n\nSN-002\n",
        note: "  Lô đầu tháng  ",
      }),
    ).toEqual({
      ok: true,
      value: {
        quantity: 2,
        serialNumbers: ["SN-001", "SN-002"],
        note: "Lô đầu tháng",
      },
    });
  });

  it("rejects empty, invalid, duplicate, and over-limit serial batches", () => {
    expect(
      validateSerialStockReceipt({ serialText: "   \n ", note: "" }).ok,
    ).toBe(false);

    const invalid = validateSerialStockReceipt({
      serialText: "SN-001\n-BAD\nSN@2",
      note: "",
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.errors.serialNumbers).toContain("-BAD");
      expect(invalid.errors.serialNumbers).toContain("SN@2");
    }

    const duplicate = validateSerialStockReceipt({
      serialText: "sn-001\nSN-002\nSN-001",
      note: "",
    });
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.errors.serialNumbers).toContain("SN-001");
    }

    const tooMany = validateSerialStockReceipt({
      serialText: Array.from(
        { length: MAX_SERIAL_BATCH + 1 },
        (_, index) => `SN-${index + 1}`,
      ).join("\n"),
      note: "",
    });
    expect(tooMany.ok).toBe(false);
    if (!tooMany.ok) {
      expect(tooMany.errors.serialNumbers).toContain(String(MAX_SERIAL_BATCH));
    }
  });
});

describe("validateSerialStockRemoval", () => {
  it("accepts selected serials with valid reason and note", () => {
    expect(
      validateSerialStockRemoval({
        selectedSerials: ["sn-001", "SN-002", "SN-001"],
        reason: "damaged",
        note: "  ",
      }),
    ).toEqual({
      ok: true,
      value: {
        quantity: 2,
        serialNumbers: ["SN-001", "SN-002"],
        reason: "damaged",
        note: null,
      },
    });
  });

  it("rejects empty selection, missing reason, or missing note for other", () => {
    const empty = validateSerialStockRemoval({
      selectedSerials: [],
      reason: "other",
      note: "",
    });
    expect(empty.ok).toBe(false);
    if (!empty.ok) {
      expect(empty.errors.serialNumbers).toBeDefined();
      expect(empty.errors.note).toBeDefined();
    }
  });
});

describe("validateLowStockLevel", () => {
  it("treats empty or whitespace input as null (disabled)", () => {
    expect(validateLowStockLevel("")).toEqual({ ok: true, value: null });
    expect(validateLowStockLevel("   ")).toEqual({ ok: true, value: null });
  });

  it("accepts integers from 0 to 1,000,000", () => {
    expect(validateLowStockLevel("0")).toEqual({ ok: true, value: 0 });
    expect(validateLowStockLevel(" 15 ")).toEqual({ ok: true, value: 15 });
    expect(validateLowStockLevel(String(MAX_LOW_STOCK_LEVEL))).toEqual({
      ok: true,
      value: MAX_LOW_STOCK_LEVEL,
    });
  });

  it("rejects negative, fractional, non-numeric, or above-max inputs", () => {
    for (const invalid of [
      "-1",
      "1.5",
      "abc",
      String(MAX_LOW_STOCK_LEVEL + 1),
    ]) {
      const result = validateLowStockLevel(invalid);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toContain("1.000.000");
      }
    }
  });
});

describe("readLowStockLevelErrors", () => {
  it("maps 400 lowStockLevel errors to field error and 404 to general error", () => {
    expect(
      readLowStockLevelErrors({
        status: "invalid",
        fields: ["lowStockLevel"],
        errors: { lowStockLevel: ["Out of range"] },
      }),
    ).toEqual({
      general: null,
      lowStockLevel: "Ngưỡng cảnh báo phải là số nguyên từ 0 đến 1.000.000.",
    });

    expect(readLowStockLevelErrors({ status: "notFound" })).toEqual({
      general: "Sản phẩm không còn tồn tại.",
    });
  });
});
