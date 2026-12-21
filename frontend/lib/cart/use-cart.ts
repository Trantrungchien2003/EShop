"use client";

import { useSyncExternalStore } from "react";

import {
  getCartItemCount,
  getCartServerSnapshot,
  getCartSnapshot,
  subscribeCart,
  type CartItem,
} from "./cart-storage";

function subscribeNoop(): () => void {
  return () => {};
}

function getClientReady(): boolean {
  return true;
}

function getServerReady(): boolean {
  return false;
}

export type UseCartResult = {
  items: CartItem[];
  totalQuantity: number;
  isLoaded: boolean;
};

/** Subscribes to the browser cart without causing hydration mismatches. */
export function useCart(): UseCartResult {
  const items = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getCartServerSnapshot,
  );
  const isLoaded = useSyncExternalStore(
    subscribeNoop,
    getClientReady,
    getServerReady,
  );

  return {
    items,
    totalQuantity: getCartItemCount(items),
    isLoaded,
  };
}
