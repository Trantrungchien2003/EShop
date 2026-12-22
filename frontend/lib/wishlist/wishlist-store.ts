import {
  getWishlistIds,
  removeWishlistProduct,
  saveWishlistProduct,
  type WishlistMutationResult,
} from "./wishlist-api";

export type WishlistErrorKind =
  "wishlistFull" | "notFound" | "unauthorized" | "failed";

export type WishlistError = {
  productId: number;
  kind: WishlistErrorKind;
  seq: number;
};

export type WishlistSnapshot = {
  status: "idle" | "loading" | "ready";
  ids: readonly number[];
  pendingIds: readonly number[];
  lastError: WishlistError | null;
};

export type WishlistToggleResult =
  { ok: true; saved: boolean } | { ok: false; error: WishlistErrorKind };

const IDLE_SNAPSHOT: WishlistSnapshot = {
  status: "idle",
  ids: [],
  pendingIds: [],
  lastError: null,
};

let snapshot: WishlistSnapshot = IDLE_SNAPSHOT;
let loadRequest: Promise<void> | null = null;
let stateVersion = 0;
let errorSeq = 0;
const listeners = new Set<() => void>();

function emit(next: WishlistSnapshot): void {
  snapshot = next;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeWishlist(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getWishlistSnapshot(): WishlistSnapshot {
  return snapshot;
}

export function getWishlistServerSnapshot(): WishlistSnapshot {
  return IDLE_SNAPSHOT;
}

/**
 * Loads saved product ids once per page load after the customer session is
 * confirmed signed in.
 */
export function ensureWishlistLoaded(): void {
  if (loadRequest !== null || snapshot.status === "ready") return;

  const expectedVersion = stateVersion;
  emit({ ...snapshot, status: "loading" });

  loadRequest = getWishlistIds().then((result) => {
    if (stateVersion !== expectedVersion) {
      if (snapshot.status !== "ready") {
        emit({ ...snapshot, status: "ready" });
      }
      return;
    }

    if (result.status === "ok") {
      emit({
        ...snapshot,
        status: "ready",
        ids: result.data,
      });
    } else {
      emit({
        ...snapshot,
        status: "ready",
      });
    }
  });
}

/** Replaces the store's saved ids from an authoritative wishlist page response. */
export function syncWishlistIds(ids: readonly number[]): void {
  const clean: number[] = [];
  const seen = new Set<number>();
  for (const id of ids) {
    if (!Number.isInteger(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    clean.push(id);
  }
  stateVersion += 1;
  emit({
    ...snapshot,
    status: "ready",
    ids: clean,
  });
}

export function clearWishlistError(productId?: number): void {
  if (!snapshot.lastError) return;
  if (productId !== undefined && snapshot.lastError.productId !== productId) {
    return;
  }
  emit({ ...snapshot, lastError: null });
}

function rollbackId(
  currentIds: readonly number[],
  productId: number,
  wasSaved: boolean,
  previousIndex: number,
): number[] {
  if (!wasSaved) {
    return currentIds.filter((id) => id !== productId);
  }
  if (currentIds.includes(productId)) {
    return [...currentIds];
  }
  const restored = [...currentIds];
  const insertAt =
    previousIndex >= 0 && previousIndex <= restored.length ? previousIndex : 0;
  restored.splice(insertAt, 0, productId);
  return restored;
}

/**
 * Optimistically saves or removes a product from the signed-in customer's
 * wishlist, rolling back only that product and recording an error on failure.
 */
export async function setWishlistSaved(
  productId: number,
  shouldSave: boolean,
): Promise<WishlistToggleResult> {
  if (!Number.isInteger(productId) || productId <= 0) {
    return { ok: false, error: "failed" };
  }
  if (snapshot.pendingIds.includes(productId)) {
    return { ok: true, saved: snapshot.ids.includes(productId) };
  }

  const previousIndex = snapshot.ids.indexOf(productId);
  const wasSaved = previousIndex >= 0;
  if (wasSaved === shouldSave) {
    return { ok: true, saved: wasSaved };
  }

  stateVersion += 1;
  const optimisticIds = shouldSave
    ? [productId, ...snapshot.ids]
    : snapshot.ids.filter((id) => id !== productId);

  emit({
    status: "ready",
    ids: optimisticIds,
    pendingIds: [...snapshot.pendingIds, productId],
    lastError:
      snapshot.lastError?.productId === productId ? null : snapshot.lastError,
  });

  const result: WishlistMutationResult = shouldSave
    ? await saveWishlistProduct(productId)
    : await removeWishlistProduct(productId);

  const nextPending = snapshot.pendingIds.filter((id) => id !== productId);

  if (result.status === "ok") {
    emit({
      ...snapshot,
      pendingIds: nextPending,
    });
    return { ok: true, saved: shouldSave };
  }

  errorSeq += 1;
  stateVersion += 1;
  emit({
    ...snapshot,
    ids: rollbackId(snapshot.ids, productId, wasSaved, previousIndex),
    pendingIds: nextPending,
    lastError: {
      productId,
      kind: result.status,
      seq: errorSeq,
    },
  });

  return { ok: false, error: result.status };
}

export function toggleWishlist(
  productId: number,
): Promise<WishlistToggleResult> {
  return setWishlistSaved(productId, !snapshot.ids.includes(productId));
}

export function resetWishlistStoreForTests(): void {
  snapshot = IDLE_SNAPSHOT;
  loadRequest = null;
  stateVersion = 0;
  errorSeq = 0;
  listeners.clear();
}
