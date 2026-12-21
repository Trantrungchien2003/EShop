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

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function clampCartQuantity(value: number): number {
  if (!Number.isFinite(value)) return MIN_CART_QUANTITY;
  return Math.min(
    MAX_CART_QUANTITY,
    Math.max(MIN_CART_QUANTITY, Math.trunc(value)),
  );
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

  try {
    target.setItem(CART_STORAGE_KEY, JSON.stringify(nextItems));
  } catch {
    return { ok: false, error: "storageUnavailable" };
  }

  return { ok: true, items: nextItems };
}
