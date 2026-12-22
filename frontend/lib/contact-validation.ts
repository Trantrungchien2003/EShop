export const MAX_EMAIL_LENGTH = 254;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VIETNAM_PHONE_PATTERN = /^(?:0|\+?84)[1-9]\d{8,9}$/;
const VIETNAM_PLUS_84_PATTERN = /^\+84[1-9]\d{8,9}$/;
const INTERNATIONAL_PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;

/** Strips allowed separators (spaces, dots, hyphens) from a Vietnamese phone input. */
export function normalizeVietnamPhone(raw: string): string {
  return raw.trim().replace(/[\s.-]+/g, "");
}

/**
 * Checks whether a phone number matches the Vietnam rule:
 * 0 + 9 or 10 digits, or +84/84 + 9 or 10 digits (first digit after prefix 1-9),
 * with spaces, dots, and hyphens allowed.
 */
export function isValidVietnamPhone(raw: string): boolean {
  const normalized = normalizeVietnamPhone(raw);
  return VIETNAM_PHONE_PATTERN.test(normalized);
}

/** Strips formatting characters from an international phone input and turns leading 00 into +. */
export function normalizeInternationalPhone(raw: string): string {
  const stripped = raw.trim().replace(/[\s.()-]+/g, "");
  if (stripped.startsWith("00")) {
    return `+${stripped.slice(2)}`;
  }
  return stripped;
}

/**
 * Checks whether an international phone includes a country code (+ or 00) and matches E.164 length.
 * Numbers starting with +84 follow the Vietnamese digit count rule.
 */
export function isValidInternationalPhone(raw: string): boolean {
  const normalized = normalizeInternationalPhone(raw);
  if (normalized.startsWith("+84")) {
    return VIETNAM_PLUS_84_PATTERN.test(normalized);
  }
  return INTERNATIONAL_PHONE_PATTERN.test(normalized);
}

/** Checks basic email format and the 254-character limit. */
export function isValidEmail(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    trimmed.length > 0 &&
    trimmed.length <= MAX_EMAIL_LENGTH &&
    EMAIL_PATTERN.test(trimmed)
  );
}
