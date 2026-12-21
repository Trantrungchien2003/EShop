const VIETNAM_PHONE_PATTERN = /^(?:0|\+?84)\d{9,10}$/;

/** Strips allowed separators (spaces, dots, hyphens) from a phone input. */
export function normalizeVietnamPhone(raw: string): string {
  return raw.trim().replace(/[\s.-]+/g, "");
}

/**
 * Checks whether a phone number matches the Vietnam rule:
 * 0 + 9 or 10 digits, or +84/84 + 9 or 10 digits, with spaces, dots, and hyphens allowed.
 */
export function isValidVietnamPhone(raw: string): boolean {
  const normalized = normalizeVietnamPhone(raw);
  return VIETNAM_PHONE_PATTERN.test(normalized);
}
