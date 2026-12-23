import { describe, expect, it } from "vitest";

import {
  formatMovementActor,
  formatQuantityDelta,
  getMovementKindLabel,
  getRemovalReasonLabel,
  STOCK_MOVEMENT_KIND_LABELS,
  STOCK_REMOVAL_REASON_LABELS,
  STOCK_REMOVAL_REASON_OPTIONS,
} from "./stock-labels";
import type { StockMovementKind, StockRemovalReason } from "./types";

describe("stock movement kind labels", () => {
  it.each<[StockMovementKind, string]>([
    ["opening", "Tồn đầu kỳ"],
    ["receipt", "Nhập kho"],
    ["removal", "Xuất kho"],
    ["correction", "Điều chỉnh"],
    ["orderConfirmed", "Duyệt đơn"],
    ["orderCancelled", "Hủy đơn"],
  ])("maps %s to %s", (kind, expected) => {
    expect(getMovementKindLabel(kind)).toBe(expected);
    expect(STOCK_MOVEMENT_KIND_LABELS[kind]).toBe(expected);
  });
});

describe("stock removal reason labels", () => {
  it.each<[StockRemovalReason, string]>([
    ["damaged", "Hỏng"],
    ["lost", "Mất"],
    ["returnedToSupplier", "Trả nhà cung cấp"],
    ["other", "Khác"],
  ])("maps %s to %s", (reason, expected) => {
    expect(getRemovalReasonLabel(reason)).toBe(expected);
    expect(STOCK_REMOVAL_REASON_LABELS[reason]).toBe(expected);
  });

  it("returns em dash when reason is null", () => {
    expect(getRemovalReasonLabel(null)).toBe("—");
  });

  it("lists all four removal reasons in the select options", () => {
    expect(STOCK_REMOVAL_REASON_OPTIONS).toEqual([
      { value: "damaged", label: "Hỏng" },
      { value: "lost", label: "Mất" },
      { value: "returnedToSupplier", label: "Trả nhà cung cấp" },
      { value: "other", label: "Khác" },
    ]);
  });
});

describe("formatQuantityDelta", () => {
  it("formats positive, negative, and zero quantities", () => {
    expect(formatQuantityDelta(12)).toBe("+12");
    expect(formatQuantityDelta(-5)).toBe("−5");
    expect(formatQuantityDelta(0)).toBe("0");
  });
});

describe("formatMovementActor", () => {
  it("returns user email when present and Hệ thống otherwise", () => {
    expect(formatMovementActor("warehouse@example.com")).toBe(
      "warehouse@example.com",
    );
    expect(formatMovementActor("  staff@test.local  ")).toBe(
      "staff@test.local",
    );
    expect(formatMovementActor(null)).toBe("Hệ thống");
    expect(formatMovementActor("")).toBe("Hệ thống");
    expect(formatMovementActor("   ")).toBe("Hệ thống");
  });
});
