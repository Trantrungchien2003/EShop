import { describe, expect, it } from "vitest";

import { isValidVietnamPhone, normalizeVietnamPhone } from "./vietnam-phone";

describe("isValidVietnamPhone", () => {
  it.each([
    "0912345678",
    "02838123456",
    "0912 345 678",
    "0912.345.678",
    "0912-345-678",
    "028 3812-3456",
    "+84912345678",
    "+84 912 345 678",
    "+84.28.3812.3456",
    "84912345678",
    "84-912-345-678",
    "84 28 3812 3456",
    "  0912 345 678  ",
  ])("accepts valid Vietnam phone %s", (value) => {
    expect(isValidVietnamPhone(value)).toBe(true);
  });

  it.each([
    "",
    "   ",
    "091234567",
    "091234567890",
    "+8491234567",
    "+8491234567890",
    "8491234567",
    "1234567890",
    "+1 555 123 4567",
    "0912 345 abc",
    "0912(345)678",
    "09+12345678",
  ])("rejects invalid Vietnam phone %s", (value) => {
    expect(isValidVietnamPhone(value)).toBe(false);
  });

  it("normalizes spaces, dots, and hyphens", () => {
    expect(normalizeVietnamPhone(" +84 912.345-678 ")).toBe("+84912345678");
  });
});
