import type { CatalogProduct } from "@/lib/catalog/types";
import type { Locale } from "@/lib/i18n/locales";

export type WishlistProductsResult =
  | { status: "ok"; data: CatalogProduct[] }
  | { status: "unauthorized" }
  | { status: "failed" };

export type WishlistIdsResult =
  | { status: "ok"; data: number[] }
  | { status: "unauthorized" }
  | { status: "failed" };

export type WishlistMutationResult =
  | { status: "ok" }
  | { status: "unauthorized" }
  | { status: "notFound" }
  | { status: "wishlistFull" }
  | { status: "failed" };

function sanitizeWishlistIds(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [];
  const ids: number[] = [];
  const seen = new Set<number>();

  for (const entry of raw) {
    if (typeof entry !== "number" || !Number.isInteger(entry) || entry <= 0) {
      continue;
    }
    if (seen.has(entry)) continue;
    seen.add(entry);
    ids.push(entry);
  }

  return ids;
}

export async function getWishlistProducts(
  language: Locale,
  signal?: AbortSignal,
): Promise<WishlistProductsResult> {
  try {
    const params = new URLSearchParams({ language });
    const response = await fetch(`/api/account/wishlist?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
      signal,
    });
    if (response.ok) {
      const data = (await response.json()) as CatalogProduct[];
      return { status: "ok", data: Array.isArray(data) ? data : [] };
    }
    if (response.status === 401) return { status: "unauthorized" };
    return { status: "failed" };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}

export async function getWishlistIds(): Promise<WishlistIdsResult> {
  try {
    const response = await fetch("/api/account/wishlist/ids", {
      method: "GET",
      cache: "no-store",
    });
    if (response.ok) {
      const data: unknown = await response.json();
      return { status: "ok", data: sanitizeWishlistIds(data) };
    }
    if (response.status === 401) return { status: "unauthorized" };
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

export async function saveWishlistProduct(
  productId: number,
): Promise<WishlistMutationResult> {
  try {
    const response = await fetch(`/api/account/wishlist/${productId}`, {
      method: "PUT",
      cache: "no-store",
    });
    if (response.ok) return { status: "ok" };
    if (response.status === 401) return { status: "unauthorized" };
    if (response.status === 404) return { status: "notFound" };
    if (response.status === 409) {
      try {
        const payload = (await response.json()) as { reason?: string };
        if (payload.reason === "wishlistFull") {
          return { status: "wishlistFull" };
        }
      } catch {
        // Non-JSON 409 falls through to failed.
      }
    }
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

export async function removeWishlistProduct(
  productId: number,
): Promise<WishlistMutationResult> {
  try {
    const response = await fetch(`/api/account/wishlist/${productId}`, {
      method: "DELETE",
      cache: "no-store",
    });
    if (response.ok) return { status: "ok" };
    if (response.status === 401) return { status: "unauthorized" };
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}
