import { describe, expect, it } from "vitest";

import vi from "@/lib/i18n/dictionaries/vi.json";

import { describeErrors, isAcceptedPhone } from "./field-errors";

const LABELS = vi.account.errors;

describe("describeErrors", () => {
  it.each([
    ["fullName", "required", LABELS.fullNameRequired],
    ["fullName", "tooLong", LABELS.fullNameTooLong],
    ["email", "required", LABELS.emailRequired],
    ["email", "invalid", LABELS.emailInvalid],
    ["phone", "invalid", LABELS.phoneInvalid],
    ["password", "required", LABELS.passwordRequired],
    ["password", "tooShort", LABELS.passwordTooShort],
    ["password", "tooWeak", LABELS.passwordTooWeak],
    ["password", "samePassword", LABELS.samePassword],
    ["password", "wrongPassword", LABELS.wrongPassword],
    ["newPassword", "required", LABELS.passwordRequired],
    ["newPassword", "tooShort", LABELS.passwordTooShort],
    ["newPassword", "tooWeak", LABELS.passwordTooWeak],
    ["newPassword", "samePassword", LABELS.samePassword],
    ["newPassword", "wrongPassword", LABELS.wrongPassword],
    ["currentPassword", "wrongPassword", LABELS.wrongPassword],
    ["hasConsented", "required", LABELS.consentRequired],
    ["token", "invalidToken", LABELS.invalidLink],
  ])("maps %s.%s to the localized message", (field, code, expected) => {
    expect(describeErrors({ [field]: [code] }, LABELS)).toEqual({
      [field]: expected,
    });
  });

  it.each([
    ["fullName", LABELS.fullNameRequired],
    ["email", LABELS.emailRequired],
    ["phone", LABELS.phoneInvalid],
    ["password", LABELS.passwordRequired],
    ["newPassword", LABELS.passwordRequired],
    ["currentPassword", LABELS.wrongPassword],
    ["hasConsented", LABELS.consentRequired],
    ["token", LABELS.invalidLink],
  ])(
    "falls back to the first message for unknown codes on %s",
    (field, expected) => {
      expect(describeErrors({ [field]: ["unknownCode"] }, LABELS)).toEqual({
        [field]: expected,
      });
    },
  );

  it("picks one message per field and ignores unknown fields or empty code lists", () => {
    expect(
      describeErrors(
        {
          email: ["invalid", "required"],
          password: ["tooShort", "tooWeak"],
          unknownField: ["required"],
          phone: [],
        },
        LABELS,
      ),
    ).toEqual({
      email: LABELS.emailInvalid,
      password: LABELS.passwordTooShort,
    });
  });
});

describe("isAcceptedPhone", () => {
  it.each([
    "",
    "  ",
    "0901234567",
    "090 123 4567",
    "+84901234567",
    "+14155550123",
  ])("accepts %j", (value) => {
    expect(isAcceptedPhone(value)).toBe(true);
  });

  it.each(["12345", "090123", "+84 12", "abc"])("refuses %j", (value) => {
    expect(isAcceptedPhone(value)).toBe(false);
  });
});
