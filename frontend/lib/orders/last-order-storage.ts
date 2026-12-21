import type { OrderTracking } from "./types";

export const LAST_ORDER_STORAGE_KEY = "eshop-last-order";

export type LastOrderReference = {
  code: string;
  phone: string;
};

export type SessionStorageLike = Pick<Storage, "getItem" | "setItem">;

let lastOrderInMemory: {
  reference: LastOrderReference;
  order: OrderTracking;
} | null = null;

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

/** Writes { code, phone } to sessionStorage, tolerating private-mode or quota errors. */
export function writeLastOrderReference(
  reference: LastOrderReference,
  storage?: SessionStorageLike | null,
): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;

  try {
    target.setItem(
      LAST_ORDER_STORAGE_KEY,
      JSON.stringify({ code: reference.code, phone: reference.phone }),
    );
    return true;
  } catch {
    return false;
  }
}

/** Reads { code, phone } from sessionStorage, returning null when missing, broken, or blocked. */
export function readLastOrderReference(
  storage?: SessionStorageLike | null,
): LastOrderReference | null {
  const target = resolveStorage(storage);
  if (!target) return null;

  let raw: string | null;
  try {
    raw = target.getItem(LAST_ORDER_STORAGE_KEY);
  } catch {
    return null;
  }

  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.code !== "string" || typeof record.phone !== "string") {
    return null;
  }

  const code = record.code.trim();
  const phone = record.phone.trim();
  if (!code || !phone) return null;

  return { code, phone };
}

/** Saves the last placed order in memory and sessionStorage so confirmation still works if storage is blocked. */
export function saveLastOrder(
  order: OrderTracking,
  phone: string,
  storage?: SessionStorageLike | null,
): boolean {
  const reference: LastOrderReference = {
    code: order.code,
    phone: phone.trim(),
  };
  lastOrderInMemory = { reference, order };
  return writeLastOrderReference(reference, storage);
}

/** Returns the last placed order kept in memory for the current tab, if any. */
export function getLastOrderInMemory(): {
  reference: LastOrderReference;
  order: OrderTracking;
} | null {
  return lastOrderInMemory;
}

/** Clears the in-memory last order cache (used in tests). */
export function clearLastOrderInMemory(): void {
  lastOrderInMemory = null;
}
