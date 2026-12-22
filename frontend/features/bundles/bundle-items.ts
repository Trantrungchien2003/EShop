import {
  clampCartQuantity,
  MAX_CART_ITEMS,
  type CartItem,
} from "@/lib/cart/cart-storage";

/** The address-bar parameter that holds the set, so it survives a reload and can be shared. */
export const BUNDLE_ITEMS_PARAM = "items";

const ITEM_PATTERN = /^([1-9]\d{0,8})x(\d{1,2})$/;

/**
 * Reads "12x1.15x2" (product 12 once, product 15 twice). Ignores broken or
 * repeated entries and anything past the 50 products a cart can hold.
 */
export function readBundleItems(
  value: string | string[] | null | undefined,
): CartItem[] {
  if (typeof value !== "string" || value === "") return [];

  const items: CartItem[] = [];
  for (const token of value.split(".")) {
    const match = ITEM_PATTERN.exec(token);
    if (!match) continue;

    const productId = Number(match[1]);
    if (items.some((item) => item.productId === productId)) continue;

    items.push({ productId, quantity: clampCartQuantity(Number(match[2])) });
    if (items.length >= MAX_CART_ITEMS) break;
  }

  return items;
}

/** Writes the set for the address bar; an empty set is an empty string. */
export function writeBundleItems(items: readonly CartItem[]): string {
  return items
    .map(({ productId, quantity }) => `${productId}x${quantity}`)
    .join(".");
}

/** Sets the quantity of a product, adding it at the end when it is not in the set yet. */
export function setBundleQuantity(
  items: readonly CartItem[],
  productId: number,
  quantity: number,
): CartItem[] {
  const safeQuantity = clampCartQuantity(quantity);
  if (!items.some((item) => item.productId === productId)) {
    return items.length >= MAX_CART_ITEMS
      ? [...items]
      : [...items, { productId, quantity: safeQuantity }];
  }

  return items.map((item) =>
    item.productId === productId ? { productId, quantity: safeQuantity } : item,
  );
}

export function removeBundleItem(
  items: readonly CartItem[],
  productId: number,
): CartItem[] {
  return items.filter((item) => item.productId !== productId);
}
