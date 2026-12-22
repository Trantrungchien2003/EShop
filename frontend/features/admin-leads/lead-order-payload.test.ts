import { describe, expect, it } from "vitest";

import {
  buildLeadOrderBody,
  calculateLeadOrderEstimate,
  parseUnitPriceInput,
  resolveLeadOrderRequest,
  type LeadOrderDraft,
} from "./lead-order-payload";
import type { OrderProduct } from "./types";

const FIXED_PRODUCT: OrderProduct = {
  id: 10,
  sku: "XP-Q200",
  name: "Máy in hóa đơn Xprinter",
  isQuoteOnly: false,
  priceVnd: 1500000,
  priceUsd: 65,
  salePriceVnd: 1290000,
  salePriceUsd: 55.5,
  stock: 8,
};

const QUOTE_PRODUCT: OrderProduct = {
  id: 20,
  sku: "POS-PRO",
  name: "Máy POS cảm ứng hai màn hình",
  isQuoteOnly: true,
  priceVnd: null,
  priceUsd: null,
  salePriceVnd: null,
  salePriceUsd: null,
  stock: 3,
};

function makeDraft(overrides?: Partial<LeadOrderDraft>): LeadOrderDraft {
  return {
    customerName: "Nguyễn Văn A",
    phone: "0901234567",
    email: "a@example.com",
    countryCode: "VN",
    province: "Hà Nội",
    address: "123 Phố Huế",
    note: "Giao giờ hành chính",
    paymentMethod: "bankTransfer",
    lines: [
      {
        lineId: "line-1",
        product: FIXED_PRODUCT,
        quantity: "2",
        unitPriceInput: "999999",
      },
      {
        lineId: "line-2",
        product: QUOTE_PRODUCT,
        quantity: "1",
        unitPriceInput: "5.500.000",
      },
    ],
    ...overrides,
  };
}

describe("parseUnitPriceInput", () => {
  it("requires positive whole numbers for VND", () => {
    expect(parseUnitPriceInput("5.500.000", "VND")).toEqual({
      ok: true,
      value: 5500000,
    });
    expect(parseUnitPriceInput("0", "VND").ok).toBe(false);
    expect(parseUnitPriceInput("100.5", "VND").ok).toBe(false);
  });

  it("allows positive cents for USD and rejects comma decimals", () => {
    expect(parseUnitPriceInput("249.95", "USD")).toEqual({
      ok: true,
      value: 249.95,
    });
    expect(parseUnitPriceInput("0", "USD").ok).toBe(false);
    expect(parseUnitPriceInput("249,95", "USD").ok).toBe(false);
    expect(parseUnitPriceInput("249.955", "USD").ok).toBe(false);
  });
});

describe("calculateLeadOrderEstimate", () => {
  it("uses sale price for fixed products and agreed price for quote-only products", () => {
    const draft = makeDraft();
    expect(calculateLeadOrderEstimate(draft.lines, "VND")).toEqual({
      amount: 1290000 * 2 + 5500000,
      currency: "VND",
      hasIncompleteLine: false,
    });

    const usdEstimate = calculateLeadOrderEstimate(
      [
        {
          lineId: "l1",
          product: FIXED_PRODUCT,
          quantity: "2",
          unitPriceInput: "",
        },
        {
          lineId: "l2",
          product: QUOTE_PRODUCT,
          quantity: "1",
          unitPriceInput: "210.25",
        },
      ],
      "USD",
    );
    expect(usdEstimate).toEqual({
      amount: 321.25,
      currency: "USD",
      hasIncompleteLine: false,
    });
  });

  it("marks incomplete lines when a quote-only price is missing", () => {
    const estimate = calculateLeadOrderEstimate(
      [
        {
          lineId: "l1",
          product: QUOTE_PRODUCT,
          quantity: "2",
          unitPriceInput: "",
        },
      ],
      "VND",
    );
    expect(estimate.hasIncompleteLine).toBe(true);
    expect(estimate.amount).toBe(0);
  });
});

describe("buildLeadOrderBody", () => {
  it("sends null unitPrice for fixed-price products and parsed unitPrice for quote-only products", () => {
    const result = buildLeadOrderBody(makeDraft(), "v1");
    expect(result).toEqual({
      ok: true,
      body: {
        version: "v1",
        customerName: "Nguyễn Văn A",
        phone: "0901234567",
        email: "a@example.com",
        countryCode: "VN",
        province: "Hà Nội",
        address: "123 Phố Huế",
        note: "Giao giờ hành chính",
        paymentMethod: "bankTransfer",
        items: [
          { productId: 10, quantity: 2, unitPrice: null },
          { productId: 20, quantity: 1, unitPrice: 5500000 },
        ],
      },
    });
  });

  it("converts blank email and note to null", () => {
    const result = buildLeadOrderBody(
      makeDraft({ email: "   ", note: "" }),
      "v2",
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.body.email).toBeNull();
      expect(result.body.note).toBeNull();
    }
  });

  it("validates required fields, quantity 1-99, and quote-only unit price", () => {
    const result = buildLeadOrderBody(
      makeDraft({
        customerName: "  ",
        province: "",
        lines: [
          {
            lineId: "l1",
            product: QUOTE_PRODUCT,
            quantity: "100",
            unitPriceInput: "0",
          },
        ],
      }),
      "v1",
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.customerName).toBeTruthy();
      expect(result.errors.province).toBeTruthy();
      expect(result.errors.lineErrors[0]?.quantity).toBeTruthy();
      expect(result.errors.lineErrors[0]?.unitPrice).toBeTruthy();
    }
  });
});

describe("resolveLeadOrderRequest", () => {
  it("reuses requestId when body is identical and generates a new one when body changes", () => {
    let counter = 0;
    const generateId = () => `req-${++counter}`;

    const builtFirst = buildLeadOrderBody(makeDraft(), "v1");
    expect(builtFirst.ok).toBe(true);
    if (!builtFirst.ok) return;

    const first = resolveLeadOrderRequest(builtFirst.body, null, generateId);
    expect(first.request.requestId).toBe("req-1");

    // Identical retry reuses the same requestId.
    const retry = resolveLeadOrderRequest(
      builtFirst.body,
      first.entry,
      generateId,
    );
    expect(retry.request.requestId).toBe("req-1");

    // Changing any field creates a new requestId.
    const builtChanged = buildLeadOrderBody(
      makeDraft({ address: "456 Lê Lợi" }),
      "v1",
    );
    expect(builtChanged.ok).toBe(true);
    if (!builtChanged.ok) return;

    const changed = resolveLeadOrderRequest(
      builtChanged.body,
      retry.entry,
      generateId,
    );
    expect(changed.request.requestId).toBe("req-2");
  });
});
