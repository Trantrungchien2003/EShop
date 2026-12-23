export const DISCOUNT_CODE_STORAGE_KEY = "eshop-discount-code";

export const MAX_DISCOUNT_CODE_LENGTH = 30;

export type SessionStorageLike = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

function getDefaultSessionStorage(): SessionStorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function resolveStorage(
  storage?: SessionStorageLike | null,
): SessionStorageLike | null {
  return storage === undefined ? getDefaultSessionStorage() : storage;
}

/** Trims, uppercases, and caps a discount code to the API's 30-character limit. */
export function normalizeDiscountCode(raw: string): string {
  return raw.trim().toUpperCase().slice(0, MAX_DISCOUNT_CODE_LENGTH);
}

/** Reads the saved discount code from sessionStorage, returning null when missing or blocked. */
export function readDiscountCode(
  storage?: SessionStorageLike | null,
): string | null {
  const target = resolveStorage(storage);
  if (!target) return null;

  try {
    const raw = target.getItem(DISCOUNT_CODE_STORAGE_KEY);
    if (!raw) return null;
    const normalized = normalizeDiscountCode(raw);
    return normalized.length > 0 ? normalized : null;
  } catch {
    return null;
  }
}

/** Writes the normalized discount code to sessionStorage; removes it when blank. Never throws. */
export function writeDiscountCode(
  code: string,
  storage?: SessionStorageLike | null,
): boolean {
  const normalized = normalizeDiscountCode(code);
  if (!normalized) {
    return clearDiscountCode(storage);
  }

  const target = resolveStorage(storage);
  if (!target) return false;

  try {
    target.setItem(DISCOUNT_CODE_STORAGE_KEY, normalized);
    return true;
  } catch {
    return false;
  }
}

/** Removes the saved discount code from sessionStorage, tolerating blocked storage. */
export function clearDiscountCode(
  storage?: SessionStorageLike | null,
): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;

  try {
    target.removeItem(DISCOUNT_CODE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
