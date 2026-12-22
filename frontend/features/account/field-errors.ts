import {
  isValidInternationalPhone,
  isValidVietnamPhone,
} from "@/lib/contact-validation";
import type { Dictionary } from "@/lib/i18n/get-dictionary";

export const FULL_NAME_MAX_LENGTH = 100;
export const PHONE_MAX_LENGTH = 40;
export const PASSWORD_MAX_LENGTH = 128;
export const MIN_PASSWORD_LENGTH = 12;

type ErrorLabels = Dictionary["account"]["errors"];
type ErrorKey = keyof ErrorLabels;

type FieldMapping = {
  fallback: ErrorKey;
  codes: Record<string, ErrorKey>;
};

const PASSWORD_MAPPING: FieldMapping = {
  fallback: "passwordRequired",
  codes: {
    required: "passwordRequired",
    tooShort: "passwordTooShort",
    tooWeak: "passwordTooWeak",
    samePassword: "samePassword",
    wrongPassword: "wrongPassword",
  },
};

const FIELD_MAPPINGS: Record<string, FieldMapping> = {
  fullName: {
    fallback: "fullNameRequired",
    codes: {
      required: "fullNameRequired",
      tooLong: "fullNameTooLong",
    },
  },
  email: {
    fallback: "emailRequired",
    codes: {
      required: "emailRequired",
      invalid: "emailInvalid",
    },
  },
  phone: {
    fallback: "phoneInvalid",
    codes: {
      invalid: "phoneInvalid",
    },
  },
  password: PASSWORD_MAPPING,
  newPassword: PASSWORD_MAPPING,
  currentPassword: {
    fallback: "wrongPassword",
    codes: {
      wrongPassword: "wrongPassword",
    },
  },
  hasConsented: {
    fallback: "consentRequired",
    codes: {
      required: "consentRequired",
    },
  },
  token: {
    fallback: "invalidLink",
    codes: {
      invalidToken: "invalidLink",
    },
  },
};

/** A phone number is optional; when given, it must be Vietnamese or start with a country code, as the API requires. */
export function isAcceptedPhone(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed === "" ||
    isValidVietnamPhone(trimmed) ||
    isValidInternationalPhone(trimmed)
  );
}

/** Turns API validation codes into one localized message per known field. */
export function describeErrors(
  errors: Record<string, string[]>,
  labels: ErrorLabels,
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [field, codes] of Object.entries(errors)) {
    if (!Object.hasOwn(FIELD_MAPPINGS, field) || codes.length === 0) continue;

    const mapping = FIELD_MAPPINGS[field];
    let matchedKey: ErrorKey | undefined;

    for (const code of codes) {
      if (Object.hasOwn(mapping.codes, code)) {
        matchedKey = mapping.codes[code];
        break;
      }
    }

    result[field] = labels[matchedKey ?? mapping.fallback];
  }

  return result;
}
