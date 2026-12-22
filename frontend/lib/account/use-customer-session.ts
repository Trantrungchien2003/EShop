"use client";

import { useSyncExternalStore } from "react";

import {
  getCustomerSessionServerSnapshot,
  getCustomerSessionSnapshot,
  subscribeCustomerSession,
  type CustomerSession,
} from "./customer-session";

/** Who is signed in to the shop: loading until the API answers, then a guest or a customer. */
export function useCustomerSession(): CustomerSession {
  return useSyncExternalStore(
    subscribeCustomerSession,
    getCustomerSessionSnapshot,
    getCustomerSessionServerSnapshot,
  );
}
