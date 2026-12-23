import { afterEach, describe, expect, it } from "vitest";

import {
  clearLastOrderInMemory,
  getLastOrderInMemory,
  LAST_ORDER_STORAGE_KEY,
  readLastOrderReference,
  saveLastOrder,
  writeLastOrderReference,
  type SessionStorageLike,
} from "./last-order-storage";
import type { OrderTracking } from "./types";

function createFakeStorage(
  initial: Record<string, string> = {},
): SessionStorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
  };
}

const SAMPLE_ORDER: OrderTracking = {
  code: "DH261221-0001",
  status: "new",
  createdAt: "2026-12-21T07:00:00Z",
  language: "vi",
  currency: "vnd",
  paymentMethod: "cashOnDelivery",
  paymentStatus: "unpaid",
  items: [],
  itemsTotal: 1290000,
  discountCode: null,
  discountAmount: 0,
  shippingFee: null,
  total: 1290000,
  amountDue: 1290000,
  history: [{ status: "new", at: "2026-12-21T07:00:00Z" }],
  bankTransfer: null,
  canPayOnline: false,
};

afterEach(() => {
  clearLastOrderInMemory();
});

describe("last-order-storage", () => {
  it("writes and reads { code, phone } under eshop-last-order", () => {
    const storage = createFakeStorage();

    expect(
      writeLastOrderReference(
        { code: "DH261221-0001", phone: "0912345678" },
        storage,
      ),
    ).toBe(true);
    expect(storage.data.get(LAST_ORDER_STORAGE_KEY)).toBe(
      JSON.stringify({ code: "DH261221-0001", phone: "0912345678" }),
    );
    expect(readLastOrderReference(storage)).toEqual({
      code: "DH261221-0001",
      phone: "0912345678",
    });
  });

  it("ignores broken JSON or incomplete records", () => {
    expect(
      readLastOrderReference(
        createFakeStorage({ [LAST_ORDER_STORAGE_KEY]: "{bad" }),
      ),
    ).toBeNull();
    expect(
      readLastOrderReference(
        createFakeStorage({
          [LAST_ORDER_STORAGE_KEY]: JSON.stringify({ code: "DH1", phone: "" }),
        }),
      ),
    ).toBeNull();
    expect(readLastOrderReference(null)).toBeNull();
  });

  it("keeps the order in memory when sessionStorage throws", () => {
    const blocked: SessionStorageLike = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      },
    };

    expect(saveLastOrder(SAMPLE_ORDER, " 0912 345 678 ", blocked)).toBe(false);
    expect(readLastOrderReference(blocked)).toBeNull();
    expect(getLastOrderInMemory()).toEqual({
      reference: { code: "DH261221-0001", phone: "0912 345 678" },
      order: SAMPLE_ORDER,
    });
  });
});
