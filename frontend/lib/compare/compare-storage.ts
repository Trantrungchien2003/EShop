import type { Locale } from "@/lib/i18n/locales";

export const COMPARE_STORAGE_KEY = "eshop-compare";

export const MAX_COMPARE_ITEMS = 4;

export type CompareError = "storageUnavailable" | "compareFull";

export type CompareAddResult =
  { ok: true; ids: number[] } | { ok: false; error: CompareError };

export type CompareWriteResult =
  { ok: true; ids: number[] } | { ok: false; error: "storageUnavailable" };

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

const EMPTY_COMPARE: number[] = [];

const compareListeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedSnapshot: number[] = EMPTY_COMPARE;

/** Keeps distinct positive integer product ids, newest last, at most 4. */
export function sanitizeCompareIds(entries: readonly unknown[]): number[] {
  const ids: number[] = [];
  const seen = new Set<number>();

  for (const entry of entries) {
    if (typeof entry !== "number" || !Number.isInteger(entry) || entry <= 0) {
      continue;
    }
    if (seen.has(entry)) continue;

    seen.add(entry);
    ids.push(entry);
    if (ids.length >= MAX_COMPARE_ITEMS) break;
  }

  return ids;
}

/** Builds the customer compare page URL carrying the selected ids. */
export function getCompareHref(locale: Locale, ids: readonly number[]): string {
  const clean = sanitizeCompareIds(ids);
  if (clean.length === 0) return `/${locale}/compare`;
  return `/${locale}/compare?ids=${clean.join(".")}`;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function resolveStorage(storage?: StorageLike | null): StorageLike | null {
  return storage === undefined ? getDefaultStorage() : storage;
}

function notifyCompareListeners(): void {
  for (const listener of compareListeners) {
    listener();
  }
}

function updateSnapshotCache(raw: string | null, ids: number[]): void {
  cachedRaw = raw;
  cachedSnapshot = ids.length === 0 ? EMPTY_COMPARE : ids;
}

function parseCompareJson(raw: string | null): number[] {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];
  return sanitizeCompareIds(parsed);
}

function saveCompareIds(
  target: StorageLike,
  ids: number[],
  isDefaultStorage: boolean,
): boolean {
  const serialized = JSON.stringify(ids);
  try {
    target.setItem(COMPARE_STORAGE_KEY, serialized);
  } catch {
    return false;
  }

  if (isDefaultStorage) {
    updateSnapshotCache(serialized, ids);
    notifyCompareListeners();
  }

  return true;
}

/** Reads product ids from storage, ignoring broken, duplicate or foreign values. */
export function readCompareIds(storage?: StorageLike | null): number[] {
  const target = resolveStorage(storage);
  if (!target) return [];

  try {
    return parseCompareJson(target.getItem(COMPARE_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Cached client snapshot for React's useSyncExternalStore. */
export function getCompareSnapshot(): number[] {
  const target = getDefaultStorage();
  if (!target) {
    updateSnapshotCache(null, EMPTY_COMPARE);
    return EMPTY_COMPARE;
  }

  let raw: string | null;
  try {
    raw = target.getItem(COMPARE_STORAGE_KEY);
  } catch {
    updateSnapshotCache(null, EMPTY_COMPARE);
    return EMPTY_COMPARE;
  }

  if (raw === cachedRaw) {
    return cachedSnapshot;
  }

  const parsed = parseCompareJson(raw);
  updateSnapshotCache(raw, parsed);
  return cachedSnapshot;
}

/** Stable empty server snapshot for React's useSyncExternalStore. */
export function getCompareServerSnapshot(): number[] {
  return EMPTY_COMPARE;
}

/**
 * Subscribes to compare list updates in this tab and from other tabs via the
 * browser's "storage" event.
 */
export function subscribeCompare(listener: () => void): () => void {
  compareListeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === COMPARE_STORAGE_KEY) {
      listener();
    }
  };

  const hasWindow =
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function";
  if (hasWindow) {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    compareListeners.delete(listener);
    if (hasWindow) {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

/**
 * Adds a product id to the end of the compare list (at most 4 distinct ids).
 * Never throws on private mode or quota errors.
 */
export function addToCompare(
  productId: number,
  storage?: StorageLike | null,
): CompareAddResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  if (!Number.isInteger(productId) || productId <= 0) {
    return { ok: false, error: "storageUnavailable" };
  }

  let raw: string | null;
  try {
    raw = target.getItem(COMPARE_STORAGE_KEY);
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  const ids = parseCompareJson(raw);
  if (ids.includes(productId)) {
    return { ok: true, ids };
  }

  if (ids.length >= MAX_COMPARE_ITEMS) {
    return { ok: false, error: "compareFull" };
  }

  const nextIds = [...ids, productId];
  if (!saveCompareIds(target, nextIds, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, ids: nextIds };
}

/** Removes a product id while preserving the order of remaining items. */
export function removeFromCompare(
  productId: number,
  storage?: StorageLike | null,
): CompareWriteResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  if (!Number.isInteger(productId) || productId <= 0) {
    return { ok: false, error: "storageUnavailable" };
  }

  let raw: string | null;
  try {
    raw = target.getItem(COMPARE_STORAGE_KEY);
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  const ids = parseCompareJson(raw);
  const nextIds = ids.filter((id) => id !== productId);
  if (!saveCompareIds(target, nextIds, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, ids: nextIds };
}

/** Replaces the stored compare list with up to 4 sanitized distinct ids. */
export function setCompareIds(
  ids: readonly number[],
  storage?: StorageLike | null,
): CompareWriteResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  const nextIds = sanitizeCompareIds(ids);
  if (!saveCompareIds(target, nextIds, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, ids: nextIds };
}

/** Clears all product ids from the compare list. */
export function clearCompare(storage?: StorageLike | null): CompareWriteResult {
  return setCompareIds([], storage);
}
