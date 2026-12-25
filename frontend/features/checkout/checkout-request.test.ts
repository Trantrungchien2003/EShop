import { describe, expect, it, vi } from "vitest";

import type { CartSummary } from "@/lib/cart/cart-summary";
import type { OrderTracking } from "@/lib/orders/types";

import {
  buildOrderSubmitPayload,
  generateRequestId,
  mapServerCheckoutErrors,
  parsePlaceOrderResponse,
  resolveRequestId,
  validateCheckoutForm,
  type CheckoutFormValues,
  type OrderSubmitPayloadWithoutRequestId,
} from "./checkout-request";
import { VIETNAM_PROVINCES } from "./vietnam-provinces";

const SAMPLE_SUMMARY: CartSummary = {
  currency: "vnd",
  items: [
    {
      productId: 10,
      product: null,
      quantity: 2,
      status: "available",
      maxQuantity: 5,
      unitPrice: 1200000,
      tierMinQuantity: null,
      resellerLevel: null,
      originalUnitPrice: 1500000,
      codeDiscount: null,
      lineTotal: 2400000,
      lineSavings: 600000,
    },
  ],
  subtotal: 3000000,
  codeDiscount: 0,
  savings: 600000,
  total: 2400000,
  discountCode: null,
  discountCodeError: null,
  canCheckOut: true,
};

const VALID_VALUES: CheckoutFormValues = {
  customerName: "Nguyễn Văn A",
  phone: "0912 345 678",
  email: "a@example.com",
  province: "TP. Hồ Chí Minh",
  address: "123 Lê Lợi, Phường Bến Thành",
  note: "Giao giờ hành chính",
  paymentMethod: "cashOnDelivery",
  hasConsented: true,
};

const SAMPLE_ORDER: OrderTracking = {
  code: "DH261221-0001",
  status: "new",
  createdAt: "2026-12-21T07:00:00Z",
  language: "vi",
  currency: "vnd",
  paymentMethod: "cashOnDelivery",
  paymentStatus: "unpaid",
  items: [],
  itemsTotal: 2400000,
  discountCode: null,
  discountAmount: 0,
  shippingFee: null,
  total: 2400000,
  amountDue: 2400000,
  history: [{ status: "new", at: "2026-12-21T07:00:00Z" }],
  bankTransfer: null,
  canPayOnline: false,
};

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("generateRequestId", () => {
  it("uses crypto.randomUUID when available", () => {
    const id = generateRequestId({
      randomUUID: () => "11111111-2222-4333-8444-555555555555",
    });
    expect(id).toBe("11111111-2222-4333-8444-555555555555");
  });

  it("falls back to crypto.getRandomValues and produces an RFC 4122 v4 UUID", () => {
    const id = generateRequestId({
      getRandomValues<T extends ArrayBufferView | null>(array: T): T {
        if (array instanceof Uint8Array) {
          for (let index = 0; index < array.length; index += 1) {
            array[index] = index * 13;
          }
        }
        return array;
      },
    });
    expect(id).toMatch(UUID_V4_PATTERN);
  });
});

describe("resolveRequestId", () => {
  const basePayload: OrderSubmitPayloadWithoutRequestId =
    buildOrderSubmitPayload(VALID_VALUES, "vi", SAMPLE_SUMMARY, true);

  it("reuses the same requestId when the exact same payload is sent again", () => {
    const createId = vi
      .fn<() => string>()
      .mockReturnValueOnce("id-1")
      .mockReturnValueOnce("id-2");

    const first = resolveRequestId(null, basePayload, createId);
    const retry = resolveRequestId(first, { ...basePayload }, createId);

    expect(first.requestId).toBe("id-1");
    expect(retry.requestId).toBe("id-1");
    expect(createId).toHaveBeenCalledTimes(1);
  });

  it("creates a new requestId whenever any field, item, or expectedTotal changes", () => {
    const createId = vi
      .fn<() => string>()
      .mockReturnValueOnce("id-1")
      .mockReturnValueOnce("id-2")
      .mockReturnValueOnce("id-3")
      .mockReturnValueOnce("id-4");

    const first = resolveRequestId(null, basePayload, createId);
    const changedTotal = resolveRequestId(
      first,
      { ...basePayload, expectedTotal: 2500000 },
      createId,
    );
    const changedNote = resolveRequestId(
      changedTotal,
      { ...basePayload, expectedTotal: 2500000, note: "Gọi trước khi giao" },
      createId,
    );
    const changedItems = resolveRequestId(
      changedNote,
      {
        ...basePayload,
        expectedTotal: 2500000,
        note: "Gọi trước khi giao",
        items: [{ productId: 10, quantity: 3 }],
      },
      createId,
    );

    expect(changedTotal.requestId).toBe("id-2");
    expect(changedNote.requestId).toBe("id-3");
    expect(changedItems.requestId).toBe("id-4");
    expect(createId).toHaveBeenCalledTimes(4);
  });

  it("creates a new requestId when discountCode changes and includes applied code in payload", () => {
    const createId = vi
      .fn<() => string>()
      .mockReturnValueOnce("id-1")
      .mockReturnValueOnce("id-2");

    const withCodeSummary: CartSummary = {
      ...SAMPLE_SUMMARY,
      codeDiscount: 200000,
      total: 2200000,
      discountCode: { code: "SALE10", amount: 200000 },
    };
    const withCodePayload = buildOrderSubmitPayload(
      VALID_VALUES,
      "vi",
      withCodeSummary,
      true,
    );
    expect(withCodePayload.discountCode).toBe("SALE10");
    expect(basePayload.discountCode).toBeUndefined();

    const first = resolveRequestId(null, basePayload, createId);
    const second = resolveRequestId(first, withCodePayload, createId);
    expect(second.requestId).toBe("id-2");
  });
});

describe("parsePlaceOrderResponse", () => {
  it("handles 201 and idempotent 200 responses", () => {
    expect(parsePlaceOrderResponse(201, SAMPLE_ORDER)).toEqual({
      status: "created",
      order: SAMPLE_ORDER,
    });
    expect(parsePlaceOrderResponse(200, SAMPLE_ORDER)).toEqual({
      status: "created",
      order: SAMPLE_ORDER,
    });
  });

  it("handles 409 priceChanged with updated cart summary", () => {
    const updatedCart: CartSummary = { ...SAMPLE_SUMMARY, total: 2600000 };
    expect(
      parsePlaceOrderResponse(409, {
        reason: "priceChanged",
        cart: updatedCart,
      }),
    ).toEqual({
      status: "priceChanged",
      cart: updatedCart,
    });
  });

  it("treats 409 priceChanged with canCheckOut=false as itemsUnavailable", () => {
    const blockedCart: CartSummary = { ...SAMPLE_SUMMARY, canCheckOut: false };
    expect(
      parsePlaceOrderResponse(409, {
        reason: "priceChanged",
        cart: blockedCart,
      }),
    ).toEqual({
      status: "itemsUnavailable",
      cart: blockedCart,
    });
  });

  it("handles 409 itemsUnavailable", () => {
    const blockedCart: CartSummary = { ...SAMPLE_SUMMARY, canCheckOut: false };
    expect(
      parsePlaceOrderResponse(409, {
        reason: "itemsUnavailable",
        cart: blockedCart,
      }),
    ).toEqual({
      status: "itemsUnavailable",
      cart: blockedCart,
    });
  });

  it("handles 409 discountCode with error reason and updated cart summary", () => {
    const updatedCart: CartSummary = {
      ...SAMPLE_SUMMARY,
      total: 3000000,
      discountCode: null,
      discountCodeError: { reason: "ended", minimum: null },
    };

    expect(
      parsePlaceOrderResponse(409, {
        reason: "discountCode",
        discountCodeError: { reason: "ended", minimum: null },
        cart: updatedCart,
      }),
    ).toEqual({
      status: "discountCode",
      discountCodeError: { reason: "ended", minimum: null },
      cart: updatedCart,
    });
  });

  it("treats 409 discountCode with canCheckOut=false as itemsUnavailable", () => {
    const blockedCart: CartSummary = { ...SAMPLE_SUMMARY, canCheckOut: false };
    expect(
      parsePlaceOrderResponse(409, {
        reason: "discountCode",
        discountCodeError: { reason: "usedUp", minimum: null },
        cart: blockedCart,
      }),
    ).toEqual({
      status: "itemsUnavailable",
      cart: blockedCart,
    });
  });

  it("handles 401 signInRequired and 403 emailNotConfirmed responses", () => {
    expect(parsePlaceOrderResponse(401, { reason: "signInRequired" })).toEqual({
      status: "signInRequired",
    });
    expect(parsePlaceOrderResponse(401, null)).toEqual({
      status: "signInRequired",
    });
    expect(
      parsePlaceOrderResponse(403, { reason: "emailNotConfirmed" }),
    ).toEqual({
      status: "emailNotConfirmed",
    });
    expect(parsePlaceOrderResponse(403, { reason: "other" })).toEqual({
      status: "failed",
    });
  });

  it("handles 400 validation errors, 429 rate limit, and 5xx failures", () => {
    expect(
      parsePlaceOrderResponse(400, {
        errors: { phone: ["Invalid phone"], province: ["Required"] },
      }),
    ).toEqual({
      status: "invalid",
      errors: { phone: ["Invalid phone"], province: ["Required"] },
    });
    expect(parsePlaceOrderResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parsePlaceOrderResponse(503, null)).toEqual({ status: "failed" });
  });
});

describe("validateCheckoutForm and mapServerCheckoutErrors", () => {
  it("accepts a complete valid form and rejects missing or invalid fields", () => {
    expect(validateCheckoutForm(VALID_VALUES, true)).toEqual({});

    expect(
      validateCheckoutForm(
        {
          customerName: "   ",
          phone: "12345",
          email: "not-an-email",
          province: "",
          address: "",
          note: "",
          paymentMethod: "bankTransfer",
          hasConsented: false,
        },
        false,
      ),
    ).toEqual({
      customerName: "customerNameRequired",
      phone: "phoneInvalid",
      email: "emailInvalid",
      province: "provinceRequired",
      address: "addressRequired",
      paymentMethod: "paymentMethodInvalid",
      hasConsented: "consentRequired",
    });
  });

  it("accepts vnPay only when enabled and maps server unavailable errors", () => {
    const vnPayValues: CheckoutFormValues = {
      ...VALID_VALUES,
      paymentMethod: "vnPay",
    };

    expect(validateCheckoutForm(vnPayValues, false, true)).toEqual({});
    expect(validateCheckoutForm(vnPayValues, true, false)).toEqual({
      paymentMethod: "paymentMethodInvalid",
    });

    expect(
      buildOrderSubmitPayload(vnPayValues, "vi", SAMPLE_SUMMARY, false, true)
        .paymentMethod,
    ).toBe("vnPay");
    expect(
      buildOrderSubmitPayload(vnPayValues, "vi", SAMPLE_SUMMARY, true, false)
        .paymentMethod,
    ).toBe("cashOnDelivery");

    expect(
      mapServerCheckoutErrors({
        paymentMethod: ["unavailable"],
      }),
    ).toEqual({ paymentMethod: "paymentMethodUnavailable" });
  });

  it("maps server 400 errors to form fields and falls back to general message", () => {
    expect(
      mapServerCheckoutErrors({
        Phone: ["The phone number is not valid."],
        items: ["Cart items are required."],
      }),
    ).toEqual({ phone: "phoneInvalid" });
  });
});

describe("VIETNAM_PROVINCES", () => {
  it("lists all 34 unique provinces and cities since July 2025 in Vietnamese alphabetical order", () => {
    expect(VIETNAM_PROVINCES).toHaveLength(34);
    expect(new Set(VIETNAM_PROVINCES).size).toBe(34);

    const sorted = [...VIETNAM_PROVINCES].sort((first, second) =>
      first.localeCompare(second, "vi"),
    );
    expect([...VIETNAM_PROVINCES]).toEqual(sorted);
  });
});
