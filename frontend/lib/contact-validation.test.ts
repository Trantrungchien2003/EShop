import { describe, expect, it } from "vitest";

import {
  isValidEmail,
  isValidInternationalPhone,
  isValidVietnamPhone,
  MAX_EMAIL_LENGTH,
  normalizeInternationalPhone,
  normalizeVietnamPhone,
} from "./contact-validation";

describe("isValidVietnamPhone", () => {
  it.each([
    "0912345678",
    "02838123456",
    "0912 345 678",
    "0912.345.678",
    "0912-345-678",
    "+84912345678",
    "+84 912 345 678",
    "84912345678",
  ])("accepts valid Vietnam phone %s", (value) => {
    expect(isValidVietnamPhone(value)).toBe(true);
  });

  it.each([
    "",
    "0012345678",
    "091234567",
    "091234567890",
    "+84012345678",
    "+1 555 123 4567",
    "0912(345)678",
  ])("rejects invalid Vietnam phone %s", (value) => {
    expect(isValidVietnamPhone(value)).toBe(false);
  });

  it("normalizes spaces, dots, and hyphens", () => {
    expect(normalizeVietnamPhone(" +84 912.345-678 ")).toBe("+84912345678");
  });
});

describe("isValidInternationalPhone", () => {
  it.each([
    "+447911123456",
    "+44 7911 123456",
    "+1 (555) 123-4567",
    "+65 8123 4567",
    "+81-3-1234-5678",
    "+84 912 345 678",
    "+84 28 3812 3456",
    "0044 7911 123456",
    "  +49.30.1234567  ",
  ])("accepts valid international phone %s", (value) => {
    expect(isValidInternationalPhone(value)).toBe(true);
  });

  it.each([
    "",
    "   ",
    "0912345678",
    "447911123456",
    "+0123456789",
    "+1234567",
    "+1234567890123456",
    "+8412345678",
    "+84012345678",
    "+8491234567890",
    "+44 7911 abcdef",
  ])("rejects invalid international phone %s", (value) => {
    expect(isValidInternationalPhone(value)).toBe(false);
  });

  it("normalizes leading 00 and formatting characters", () => {
    expect(normalizeInternationalPhone(" 001 (555) 123-4567 ")).toBe(
      "+15551234567",
    );
  });
});

describe("isValidEmail", () => {
  it("accepts valid emails up to 254 characters", () => {
    expect(isValidEmail("buyer@example.com")).toBe(true);
    expect(isValidEmail("  sales+quote@sub.domain.co.uk  ")).toBe(true);

    const exactLimit = `${"a".repeat(MAX_EMAIL_LENGTH - "@example.com".length)}@example.com`;
    expect(exactLimit.length).toBe(MAX_EMAIL_LENGTH);
    expect(isValidEmail(exactLimit)).toBe(true);
  });

  it("rejects empty, malformed, and overly long emails", () => {
    expect(isValidEmail("")).toBe(false);
    expect(isValidEmail("   ")).toBe(false);
    expect(isValidEmail("not-an-email")).toBe(false);
    expect(isValidEmail("user@domain")).toBe(false);
    expect(isValidEmail("user name@example.com")).toBe(false);

    const tooLong = `${"a".repeat(MAX_EMAIL_LENGTH - "@example.com".length + 1)}@example.com`;
    expect(isValidEmail(tooLong)).toBe(false);
  });
});
