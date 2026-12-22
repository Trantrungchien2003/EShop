import { describe, expect, it } from "vitest";

import {
  formatMoneyForInput,
  formatMoneyPreview,
  parseMoneyInput,
} from "./money-input";

describe("parseMoneyInput (VND)", () => {
  it("parses whole numbers and thousands-grouped numbers", () => {
    expect(parseMoneyInput("30000", "VND", { allowZero: true })).toEqual({
      ok: true,
      value: 30000,
    });
    expect(parseMoneyInput("1.290.000", "VND")).toEqual({
      ok: true,
      value: 1290000,
    });
    expect(parseMoneyInput("30,000", "VND")).toEqual({
      ok: true,
      value: 30000,
    });
    expect(parseMoneyInput("30 000", "VND")).toEqual({
      ok: true,
      value: 30000,
    });
  });

  it("handles zero according to allowZero", () => {
    expect(parseMoneyInput("0", "VND", { allowZero: true })).toEqual({
      ok: true,
      value: 0,
    });
    expect(parseMoneyInput("0", "VND").ok).toBe(false);
  });

  it("rejects decimals, negatives, and empty input", () => {
    expect(parseMoneyInput("30.5", "VND", { allowZero: true }).ok).toBe(false);
    expect(parseMoneyInput("30.50", "VND", { allowZero: true }).ok).toBe(false);
    expect(parseMoneyInput("-1000", "VND", { allowZero: true }).ok).toBe(false);
    expect(parseMoneyInput("   ", "VND", { allowZero: true }).ok).toBe(false);
  });
});

describe("parseMoneyInput (USD)", () => {
  it("parses whole numbers and up to two decimal places", () => {
    expect(parseMoneyInput("0", "USD", { allowZero: true })).toEqual({
      ok: true,
      value: 0,
    });
    expect(parseMoneyInput("12.5", "USD")).toEqual({ ok: true, value: 12.5 });
    expect(parseMoneyInput("12.50", "USD")).toEqual({ ok: true, value: 12.5 });
    expect(parseMoneyInput("1,250.75", "USD")).toEqual({
      ok: true,
      value: 1250.75,
    });
  });

  it("rejects more than 2 decimal places or comma decimals", () => {
    expect(parseMoneyInput("12.345", "USD").ok).toBe(false);
    expect(parseMoneyInput("12,50", "USD").ok).toBe(false);
    expect(parseMoneyInput("-5", "USD", { allowZero: true }).ok).toBe(false);
  });
});

describe("formatMoneyPreview and formatMoneyForInput", () => {
  it("formats live preview using currency formatting", () => {
    expect(formatMoneyPreview("30000", "VND", { allowZero: true })).toContain(
      "30.000",
    );
    expect(formatMoneyPreview("12.5", "USD", { allowZero: true })).toBe(
      "$12.50",
    );
    expect(formatMoneyPreview("abc", "USD")).toBeNull();
  });

  it("formats initial numbers cleanly for input fields", () => {
    expect(formatMoneyForInput(30000, "VND")).toBe("30.000");
    expect(formatMoneyForInput(12.5, "USD")).toBe("12.50");
    expect(formatMoneyForInput(null, "VND")).toBe("");
  });
});
