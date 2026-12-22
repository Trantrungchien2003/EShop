export const CART_STORAGE_KEY = "eshop-cart";

export const MIN_CART_QUANTITY = 1;

export const MAX_CART_QUANTITY = 99;

export const MAX_CART_ITEMS = 50;

export type CartItem = {
  productId: number;
  quantity: number;
};

export type CartError = "storageUnavailable" | "cartFull";

export type AddToCartResult =
  { ok: true; items: CartItem[] } | { ok: false; error: CartError };

export type CartWriteResult =
  { ok: true; items: CartItem[] } | { ok: false; error: "storageUnavailable" };

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

const EMPTY_CART: CartItem[] = [];

const cartListeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedSnapshot: CartItem[] = EMPTY_CART;

export function clampCartQuantity(value: number): number {
  if (!Number.isFinite(value)) return MIN_CART_QUANTITY;
  return Math.min(
    MAX_CART_QUANTITY,
    Math.max(MIN_CART_QUANTITY, Math.trunc(value)),
  );
}

/** Parses and clamps a typed quantity input into the allowed 1..99 range. */
export function parseQuantityInput(raw: string): number {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return MIN_CART_QUANTITY;
  return clampCartQuantity(Number(trimmed));
}

export function stepQuantity(current: number, delta: number): number {
  return clampCartQuantity(current + delta);
}

export function getCartItemCount(items: readonly CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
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

function notifyCartListeners(): void {
  for (const listener of cartListeners) {
    listener();
  }
}

function updateSnapshotCache(raw: string | null, items: CartItem[]): void {
  cachedRaw = raw;
  cachedSnapshot = items.length === 0 ? EMPTY_CART : items;
}

function parseCartJson(raw: string | null): CartItem[] {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const items: CartItem[] = [];
  const indexById = new Map<number, number>();

  for (const entry of parsed) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      continue;
    }

    const record = entry as Record<string, unknown>;
    const productId = record.productId;
    const quantity = record.quantity;

    if (
      typeof productId !== "number" ||
      !Number.isInteger(productId) ||
      productId <= 0
    ) {
      continue;
    }

    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < MIN_CART_QUANTITY
    ) {
      continue;
    }

    const clampedQuantity = Math.min(MAX_CART_QUANTITY, quantity);
    const existingIndex = indexById.get(productId);
    if (existingIndex !== undefined) {
      items[existingIndex] = {
        productId,
        quantity: Math.min(
          MAX_CART_QUANTITY,
          items[existingIndex].quantity + clampedQuantity,
        ),
      };
      continue;
    }

    if (items.length >= MAX_CART_ITEMS) continue;

    indexById.set(productId, items.length);
    items.push({ productId, quantity: clampedQuantity });
  }

  return items;
}

function saveCartItems(
  target: StorageLike,
  items: CartItem[],
  isDefaultStorage: boolean,
): boolean {
  const serialized = JSON.stringify(items);
  try {
    target.setItem(CART_STORAGE_KEY, serialized);
  } catch {
    return false;
  }

  if (isDefaultStorage) {
    updateSnapshotCache(serialized, items);
    notifyCartListeners();
  }

  return true;
}

/** Reads [{productId, quantity}] from storage, ignoring broken or foreign entries. */
export function readCart(storage?: StorageLike | null): CartItem[] {
  const target = resolveStorage(storage);
  if (!target) return [];

  try {
    return parseCartJson(target.getItem(CART_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Cached client snapshot for React's useSyncExternalStore. */
export function getCartSnapshot(): CartItem[] {
  const target = getDefaultStorage();
  if (!target) {
    updateSnapshotCache(null, EMPTY_CART);
    return EMPTY_CART;
  }

  let raw: string | null;
  try {
    raw = target.getItem(CART_STORAGE_KEY);
  } catch {
    updateSnapshotCache(null, EMPTY_CART);
    return EMPTY_CART;
  }

  if (raw === cachedRaw) {
    return cachedSnapshot;
  }

  const parsed = parseCartJson(raw);
  updateSnapshotCache(raw, parsed);
  return cachedSnapshot;
}

/** Stable empty server snapshot for React's useSyncExternalStore. */
export function getCartServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

/**
 * Subscribes to cart updates in this tab (after our writes) and from other tabs
 * via the browser's "storage" event.
 */
export function subscribeCart(listener: () => void): () => void {
  cartListeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CART_STORAGE_KEY) {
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
    cartListeners.delete(listener);
    if (hasWindow) {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

/**
 * Adds quantity (1..99) for a product to storage, capping each product at 99
 * and the cart at 50 distinct products. Never throws on private mode or quota errors.
 */
export function addToCart(
  productId: number,
  quantity: number,
  storage?: StorageLike | null,
): AddToCartResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  if (!Number.isInteger(productId) || productId <= 0) {
    return { ok: false, error: "storageUnavailable" };
  }

  let raw: string | null;
  try {
    raw = target.getItem(CART_STORAGE_KEY);
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  const items = parseCartJson(raw);
  const safeQuantity = clampCartQuantity(quantity);
  const existingIndex = items.findIndex((item) => item.productId === productId);

  let nextItems: CartItem[];
  if (existingIndex >= 0) {
    nextItems = items.map((item, index) =>
      index === existingIndex
        ? {
            productId: item.productId,
            quantity: Math.min(MAX_CART_QUANTITY, item.quantity + safeQuantity),
          }
        : { productId: item.productId, quantity: item.quantity },
    );
  } else {
    if (items.length >= MAX_CART_ITEMS) {
      return { ok: false, error: "cartFull" };
    }
    nextItems = [
      ...items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
      })),
      { productId, quantity: safeQuantity },
    ];
  }

  if (!saveCartItems(target, nextItems, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, items: nextItems };
}

/**
 * Adds several products at once, as addToCart does for one, in a single write:
 * when they do not all fit in the 50 products of a cart, nothing is added.
 */
export function addManyToCart(
  entries: readonly CartItem[],
  storage?: StorageLike | null,
): AddToCartResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  let raw: string | null;
  try {
    raw = target.getItem(CART_STORAGE_KEY);
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  const nextItems = parseCartJson(raw).map((item) => ({ ...item }));
  for (const entry of entries) {
    if (!Number.isInteger(entry.productId) || entry.productId <= 0) continue;

    const safeQuantity = clampCartQuantity(entry.quantity);
    const existing = nextItems.find(
      (item) => item.productId === entry.productId,
    );
    if (existing) {
      existing.quantity = Math.min(
        MAX_CART_QUANTITY,
        existing.quantity + safeQuantity,
      );
    } else {
      nextItems.push({ productId: entry.productId, quantity: safeQuantity });
    }
  }

  if (nextItems.length > MAX_CART_ITEMS) {
    return { ok: false, error: "cartFull" };
  }

  if (!saveCartItems(target, nextItems, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, items: nextItems };
}

/**
 * Updates the stored quantity (clamped to 1..99) for an existing item in the cart.
 * Leaves the cart unchanged if the item is not present. Never throws on storage errors.
 */
export function setCartQuantity(
  productId: number,
  quantity: number,
  storage?: StorageLike | null,
): CartWriteResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  if (!Number.isInteger(productId) || productId <= 0) {
    return { ok: false, error: "storageUnavailable" };
  }

  let raw: string | null;
  try {
    raw = target.getItem(CART_STORAGE_KEY);
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  const items = parseCartJson(raw);
  const existingIndex = items.findIndex((item) => item.productId === productId);
  if (existingIndex < 0) {
    return { ok: true, items };
  }

  const safeQuantity = clampCartQuantity(quantity);
  const nextItems = items.map((item, index) =>
    index === existingIndex
      ? { productId: item.productId, quantity: safeQuantity }
      : { productId: item.productId, quantity: item.quantity },
  );

  if (!saveCartItems(target, nextItems, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, items: nextItems };
}

/**
 * Removes a product from the cart. Never throws on private mode or quota errors.
 */
export function removeFromCart(
  productId: number,
  storage?: StorageLike | null,
): CartWriteResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  if (!Number.isInteger(productId) || productId <= 0) {
    return { ok: false, error: "storageUnavailable" };
  }

  let raw: string | null;
  try {
    raw = target.getItem(CART_STORAGE_KEY);
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  const items = parseCartJson(raw);
  const nextItems = items
    .filter((item) => item.productId !== productId)
    .map((item) => ({ productId: item.productId, quantity: item.quantity }));

  if (!saveCartItems(target, nextItems, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, items: nextItems };
}

/**
 * Removes a set of ordered products from the cart while leaving any other items intact.
 * Never throws on private mode or quota errors.
 */
export function removeCartItems(
  productIds: readonly number[],
  storage?: StorageLike | null,
): CartWriteResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  let raw: string | null;
  try {
    raw = target.getItem(CART_STORAGE_KEY);
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  const removeSet = new Set(
    productIds.filter((id) => Number.isInteger(id) && id > 0),
  );
  const items = parseCartJson(raw);
  const nextItems = items
    .filter((item) => !removeSet.has(item.productId))
    .map((item) => ({ productId: item.productId, quantity: item.quantity }));

  if (!saveCartItems(target, nextItems, storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, items: nextItems };
}

/**
 * Clears all items from the cart. Never throws on private mode or quota errors.
 */
export function clearCart(storage?: StorageLike | null): CartWriteResult {
  const target = resolveStorage(storage);
  if (!target) {
    return { ok: false, error: "storageUnavailable" };
  }

  if (!saveCartItems(target, [], storage === undefined)) {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, items: [] };
}
