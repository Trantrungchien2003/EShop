"use client";

import { useCallback, useSyncExternalStore } from "react";

import {
  addToCompare,
  clearCompare,
  getCompareServerSnapshot,
  getCompareSnapshot,
  MAX_COMPARE_ITEMS,
  removeFromCompare,
  setCompareIds,
  subscribeCompare,
  type CompareAddResult,
  type CompareWriteResult,
} from "./compare-storage";

function subscribeNoop(): () => void {
  return () => {};
}

function getClientReady(): boolean {
  return true;
}

function getServerReady(): boolean {
  return false;
}

function addProduct(productId: number): CompareAddResult {
  return addToCompare(productId);
}

function removeProduct(productId: number): CompareWriteResult {
  return removeFromCompare(productId);
}

function clearProducts(): CompareWriteResult {
  return clearCompare();
}

function replaceProducts(productIds: readonly number[]): CompareWriteResult {
  return setCompareIds(productIds);
}

export type UseCompareResult = {
  ids: number[];
  isLoaded: boolean;
  isFull: boolean;
  has: (productId: number) => boolean;
  add: (productId: number) => CompareAddResult;
  remove: (productId: number) => CompareWriteResult;
  clear: () => CompareWriteResult;
  replace: (productIds: readonly number[]) => CompareWriteResult;
};

/** Subscribes to the browser compare list without causing hydration mismatches. */
export function useCompare(): UseCompareResult {
  const ids = useSyncExternalStore(
    subscribeCompare,
    getCompareSnapshot,
    getCompareServerSnapshot,
  );
  const isLoaded = useSyncExternalStore(
    subscribeNoop,
    getClientReady,
    getServerReady,
  );
  const has = useCallback(
    (productId: number) => ids.includes(productId),
    [ids],
  );

  return {
    ids,
    isLoaded,
    isFull: ids.length >= MAX_COMPARE_ITEMS,
    has,
    add: addProduct,
    remove: removeProduct,
    clear: clearProducts,
    replace: replaceProducts,
  };
}
