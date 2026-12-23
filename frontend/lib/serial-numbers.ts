export const MAX_SERIAL_LENGTH = 100;
export const MAX_SERIAL_BATCH = 500;

/** Matches normalized serial numbers (1..100 chars, starting with A-Z/0-9). */
export const SERIAL_NUMBER_PATTERN = /^[A-Z0-9][A-Z0-9._/-]*$/;

export type ParsedSerialLines = {
  /** Every non-empty line, trimmed and uppercased, in input order. */
  lines: string[];
  /** Unique valid serial numbers in first-seen order. */
  valid: string[];
  /** Unique invalid normalized lines in first-seen order. */
  invalid: string[];
  /** Unique normalized serial numbers that appeared more than once. */
  duplicates: string[];
};

/**
 * Normalizes a serial number by trimming whitespace and uppercasing a-z only, so a
 * character such as "ß" stays invalid instead of becoming "SS", as in Serial.Normalize.
 */
export function normalizeSerialNumber(value: string): string {
  return value.trim().replace(/[a-z]/g, (letter) => letter.toUpperCase());
}

/** Checks whether a serial number is valid after normalization. */
export function isValidSerialNumber(value: string): boolean {
  const normalized = normalizeSerialNumber(value);
  return (
    normalized.length >= 1 &&
    normalized.length <= MAX_SERIAL_LENGTH &&
    SERIAL_NUMBER_PATTERN.test(normalized)
  );
}

/** Finds unique duplicate serial numbers after normalization, in order of duplication. */
export function findDuplicateSerials(serials: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicateSet = new Set<string>();
  const duplicates: string[] = [];

  for (const raw of serials) {
    const normalized = normalizeSerialNumber(raw);
    if (!normalized) continue;
    if (seen.has(normalized)) {
      if (!duplicateSet.has(normalized)) {
        duplicateSet.add(normalized);
        duplicates.push(normalized);
      }
    } else {
      seen.add(normalized);
    }
  }

  return duplicates;
}

/**
 * Splits a multi-line serial input (one serial per line, blank lines ignored)
 * into normalized lines, unique valid serials, invalid lines, and duplicates.
 */
export function parseSerialLines(raw: string): ParsedSerialLines {
  const lines: string[] = [];
  const valid: string[] = [];
  const invalid: string[] = [];
  const duplicates: string[] = [];

  const seen = new Set<string>();
  const duplicateSet = new Set<string>();
  const validSet = new Set<string>();
  const invalidSet = new Set<string>();

  for (const rawLine of raw.split(/\r?\n/)) {
    const normalized = normalizeSerialNumber(rawLine);
    if (!normalized) continue;
    lines.push(normalized);

    if (seen.has(normalized)) {
      if (!duplicateSet.has(normalized)) {
        duplicateSet.add(normalized);
        duplicates.push(normalized);
      }
    } else {
      seen.add(normalized);
    }

    if (isValidSerialNumber(normalized)) {
      if (!validSet.has(normalized)) {
        validSet.add(normalized);
        valid.push(normalized);
      }
    } else if (!invalidSet.has(normalized)) {
      invalidSet.add(normalized);
      invalid.push(normalized);
    }
  }

  return { lines, valid, invalid, duplicates };
}

/** Formats a list of serial numbers for display inside an inline warning or error. */
export function formatSerialListPreview(
  serials: readonly string[],
  limit = 15,
): string {
  if (serials.length <= limit) return serials.join(", ");
  const remaining = serials.length - limit;
  return `${serials.slice(0, limit).join(", ")} và ${remaining} số khác`;
}

/** Safely extracts normalized serial numbers from a conflict API response payload. */
export function readSerialNumbersFromPayload(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map(normalizeSerialNumber)
    .filter(Boolean);
}
