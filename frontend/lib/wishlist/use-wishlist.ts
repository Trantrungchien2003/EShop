"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import type { CustomerSession } from "@/lib/account/customer-session";
import { useCustomerSession } from "@/lib/account/use-customer-session";

import {
  clearWishlistError,
  ensureWishlistLoaded,
  getWishlistServerSnapshot,
  getWishlistSnapshot,
  setWishlistSaved,
  subscribeWishlist,
  toggleWishlist,
  type WishlistError,
  type WishlistSnapshot,
  type WishlistToggleResult,
} from "./wishlist-store";

export type UseWishlistResult = {
  session: CustomerSession;
  status: WishlistSnapshot["status"];
  ids: readonly number[];
  lastError: WishlistError | null;
  isSaved: (productId: number) => boolean;
  isPending: (productId: number) => boolean;
  toggle: (productId: number) => Promise<WishlistToggleResult>;
  remove: (productId: number) => Promise<WishlistToggleResult>;
  clearError: (productId?: number) => void;
};

function removeProduct(productId: number): Promise<WishlistToggleResult> {
  return setWishlistSaved(productId, false);
}

/**
 * Loads the signed-in customer's saved product ids once per page load and
 * exposes optimistic add/remove actions backed by a shared external store.
 */
export function useWishlist(): UseWishlistResult {
  const session = useCustomerSession();
  const snapshot = useSyncExternalStore(
    subscribeWishlist,
    getWishlistSnapshot,
    getWishlistServerSnapshot,
  );

  useEffect(() => {
    if (session.status === "signedIn") {
      ensureWishlistLoaded();
    }
  }, [session.status]);

  const isSaved = useCallback(
    (productId: number) => snapshot.ids.includes(productId),
    [snapshot.ids],
  );
  const isPending = useCallback(
    (productId: number) => snapshot.pendingIds.includes(productId),
    [snapshot.pendingIds],
  );

  return {
    session,
    status: snapshot.status,
    ids: snapshot.ids,
    lastError: snapshot.lastError,
    isSaved,
    isPending,
    toggle: toggleWishlist,
    remove: removeProduct,
    clearError: clearWishlistError,
  };
}
