import { describe, expect, it, vi } from "vitest";

import type { CartSummary } from "@/lib/cart/cart-summary";

import {
  buildLeadSubmitPayload,
  extractQuoteProduct,
  hasQuoteProductParam,
  isFromChatParam,
  mapServerLeadErrors,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  parseLeadQuantity,
  parseQuoteProductId,
  parseSubmitLeadResponse,
  resolveLeadRequestId,
  validateLeadForm,
  type LeadFormValues,
} from "./lead-request";

const BASE_VN_QUOTE_VALUES: LeadFormValues = {
  name: "Nguyễn Văn A",
  phone: "0912 345 678",
  email: "",
  countryCode: "",
  quantity: "3",
  message: "Cần báo giá gấp",
  hasConsented: true,
  website: "",
};

const BASE_INTL_QUOTE_VALUES: LeadFormValues = {
  name: "Alex Smith",
  phone: "+44 7911 123456",
  email: "alex@example.com",
  countryCode: "GB",
  quantity: "10",
  message: "Delivery to London",
  hasConsented: true,
  website: "",
};

describe("hasQuoteProductParam and parseQuoteProductId", () => {
  it("detects when a product query parameter is present", () => {
    expect(hasQuoteProductParam({})).toBe(false);
    expect(hasQuoteProductParam({ product: "" })).toBe(false);
    expect(hasQuoteProductParam({ product: "   " })).toBe(false);
    expect(hasQuoteProductParam({ product: "12" })).toBe(true);
    expect(hasQuoteProductParam({ product: "abc" })).toBe(true);
    expect(hasQuoteProductParam({ product: ["", "5"] })).toBe(true);
  });

  it("detects when from=chat is supplied", () => {
    expect(isFromChatParam({ from: "chat" })).toBe(true);
    expect(isFromChatParam({ from: " chat " })).toBe(true);
    expect(isFromChatParam({})).toBe(false);
    expect(isFromChatParam({ from: "home" })).toBe(false);
    expect(isFromChatParam({ from: ["chat", "other"] })).toBe(false);
  });

  it("parses valid positive integer product ids and rejects others", () => {
    expect(parseQuoteProductId({ product: "42" })).toBe(42);
    expect(parseQuoteProductId({ product: " 7 " })).toBe(7);
    expect(parseQuoteProductId({})).toBeNull();
    expect(parseQuoteProductId({ product: "0" })).toBeNull();
    expect(parseQuoteProductId({ product: "-1" })).toBeNull();
    expect(parseQuoteProductId({ product: "1.5" })).toBeNull();
    expect(parseQuoteProductId({ product: "abc" })).toBeNull();
    expect(parseQuoteProductId({ product: "999999999999" })).toBeNull();
    expect(parseQuoteProductId({ product: ["1", "2"] })).toBeNull();
  });
});

describe("extractQuoteProduct", () => {
  const quoteSummary: CartSummary = {
    currency: "vnd",
    items: [
      {
        productId: 15,
        product: {
          id: 15,
          sku: "POS-900",
          name: "Máy POS 900",
          slug: "may-pos-900",
          imageUrl: "/images/products/pos-900/1.webp",
          priceVnd: null,
          priceUsd: null,
          isQuoteOnly: true,
          sale: null,
        },
        quantity: 1,
        status: "quoteOnly",
        maxQuantity: null,
        unitPrice: null,
        tierMinQuantity: null,
        resellerLevel: null,
        originalUnitPrice: null,
        lineTotal: null,
        lineSavings: null,
        codeDiscount: null,
      },
    ],
    subtotal: 0,
    savings: 0,
    codeDiscount: 0,
    total: 0,
    canCheckOut: false,
    discountCode: null,
    discountCodeError: null,
  };

  it("extracts a visible quote-only product card", () => {
    expect(extractQuoteProduct(quoteSummary, 15)).toEqual({
      id: 15,
      sku: "POS-900",
      name: "Máy POS 900",
      slug: "may-pos-900",
      imageUrl: "/images/products/pos-900/1.webp",
    });
  });

  it("returns null for unavailable or missing products", () => {
    expect(extractQuoteProduct(null, 15)).toBeNull();
    expect(extractQuoteProduct(quoteSummary, 99)).toBeNull();

    const hiddenSummary: CartSummary = {
      ...quoteSummary,
      items: [
        {
          ...quoteSummary.items[0],
          product: null,
          status: "unavailable",
        },
      ],
    };
    expect(extractQuoteProduct(hiddenSummary, 15)).toBeNull();
  });
});

describe("parseLeadQuantity", () => {
  it("accepts integers between 1 and 9999", () => {
    expect(parseLeadQuantity("1")).toBe(1);
    expect(parseLeadQuantity("9999")).toBe(9999);
    expect(parseLeadQuantity(" 25 ")).toBe(25);
  });

  it("rejects zero, negative, non-integer, or over-limit quantities", () => {
    expect(parseLeadQuantity("")).toBeNull();
    expect(parseLeadQuantity("0")).toBeNull();
    expect(parseLeadQuantity("-5")).toBeNull();
    expect(parseLeadQuantity("10000")).toBeNull();
    expect(parseLeadQuantity("2.5")).toBeNull();
    expect(parseLeadQuantity("abc")).toBeNull();
  });
});

describe("validateLeadForm", () => {
  it("validates Vietnam quote form with optional email and product quantity", () => {
    expect(
      validateLeadForm(BASE_VN_QUOTE_VALUES, {
        region: "vn",
        source: "quoteForm",
        hasProduct: true,
      }),
    ).toEqual({});

    expect(
      validateLeadForm(
        {
          ...BASE_VN_QUOTE_VALUES,
          name: "",
          phone: "12345",
          email: "bad-email",
          quantity: "0",
          message: "a".repeat(MAX_MESSAGE_LENGTH + 1),
          hasConsented: false,
        },
        {
          region: "vn",
          source: "quoteForm",
          hasProduct: true,
        },
      ),
    ).toEqual({
      name: "nameRequired",
      phone: "phoneInvalid",
      email: "emailInvalid",
      quantity: "quantityInvalid",
      message: "messageTooLong",
      hasConsented: "consentRequired",
    });
  });

  it("validates International quote form with required email, optional phone with country code, and non-VN country", () => {
    expect(
      validateLeadForm(BASE_INTL_QUOTE_VALUES, {
        region: "international",
        source: "quoteForm",
        hasProduct: true,
      }),
    ).toEqual({});

    expect(
      validateLeadForm(
        {
          ...BASE_INTL_QUOTE_VALUES,
          phone: "",
        },
        {
          region: "international",
          source: "quoteForm",
          hasProduct: false,
        },
      ),
    ).toEqual({});

    expect(
      validateLeadForm(
        {
          ...BASE_INTL_QUOTE_VALUES,
          name: "a".repeat(MAX_NAME_LENGTH + 1),
          email: "",
          phone: "0912345678",
          countryCode: "VN",
        },
        {
          region: "international",
          source: "quoteForm",
          hasProduct: false,
        },
      ),
    ).toEqual({
      name: "nameTooLong",
      email: "emailRequired",
      phone: "internationalPhoneInvalid",
      countryCode: "countryRequired",
    });
  });

  it("ignores hidden optional contact fields on the short consultation form", () => {
    expect(
      validateLeadForm(
        {
          ...BASE_VN_QUOTE_VALUES,
          email: "not-validated-when-hidden",
          quantity: "",
        },
        {
          region: "vn",
          source: "consultationForm",
          hasProduct: false,
        },
      ),
    ).toEqual({});

    expect(
      validateLeadForm(
        {
          ...BASE_INTL_QUOTE_VALUES,
          phone: "not-validated-when-hidden",
          quantity: "",
        },
        {
          region: "international",
          source: "consultationForm",
          hasProduct: false,
        },
      ),
    ).toEqual({});
  });
});

describe("buildLeadSubmitPayload and resolveLeadRequestId", () => {
  it("builds a Vietnam quote payload with product and quantity", () => {
    const payload = buildLeadSubmitPayload(BASE_VN_QUOTE_VALUES, {
      locale: "vi",
      region: "vn",
      source: "quoteForm",
      productId: 12,
    });

    expect(payload).toEqual({
      language: "vi",
      source: "quoteForm",
      chatSessionId: null,
      name: "Nguyễn Văn A",
      phone: "0912 345 678",
      email: null,
      countryCode: "VN",
      productId: 12,
      quantity: 3,
      message: "Cần báo giá gấp",
      hasConsented: true,
      website: "",
    });
  });

  it("builds an International consultation payload with phone null and no product/quantity", () => {
    const payload = buildLeadSubmitPayload(BASE_INTL_QUOTE_VALUES, {
      locale: "en",
      region: "international",
      source: "consultationForm",
      productId: null,
    });

    expect(payload).toEqual({
      language: "en",
      source: "consultationForm",
      chatSessionId: null,
      name: "Alex Smith",
      phone: null,
      email: "alex@example.com",
      countryCode: "GB",
      productId: null,
      quantity: null,
      message: "Delivery to London",
      hasConsented: true,
      website: "",
    });
  });

  it("builds a chat handoff payload keeping optional email and product fields like quoteForm", () => {
    expect(
      validateLeadForm(
        { ...BASE_VN_QUOTE_VALUES, email: "khach@example.com" },
        { region: "vn", source: "chat", hasProduct: false },
      ),
    ).toEqual({});

    const payload = buildLeadSubmitPayload(
      { ...BASE_VN_QUOTE_VALUES, email: "khach@example.com" },
      {
        locale: "vi",
        region: "vn",
        source: "chat",
        productId: null,
      },
    );

    expect(payload.source).toBe("chat");
    expect(payload.email).toBe("khach@example.com");
    expect(payload.message).toBe("Cần báo giá gấp");
  });

  it("links only chat payloads and distinguishes sessions on retry", () => {
    const options = {
      locale: "vi",
      region: "vn",
      source: "chat",
      productId: null,
    } as const;
    const chatSessionId = "01234567-89ab-cdef-0123-456789abcdef";
    const payload = buildLeadSubmitPayload(BASE_VN_QUOTE_VALUES, {
      ...options,
      chatSessionId,
    });
    expect(payload.chatSessionId).toBe(chatSessionId);
    expect(
      buildLeadSubmitPayload(BASE_VN_QUOTE_VALUES, options).chatSessionId,
    ).toBeNull();
    expect(
      buildLeadSubmitPayload(BASE_VN_QUOTE_VALUES, {
        ...options,
        source: "quoteForm",
        chatSessionId,
      }).chatSessionId,
    ).toBeNull();
    const first = resolveLeadRequestId(null, payload, () => "first");
    expect(
      resolveLeadRequestId(first, { ...payload }, () => "retry").requestId,
    ).toBe("first");
    expect(
      resolveLeadRequestId(
        first,
        { ...payload, chatSessionId: "11234567-89ab-cdef-0123-456789abcdef" },
        () => "second",
      ).requestId,
    ).toBe("second");
  });

  it("reuses requestId on identical retry and mints a new id on any change", () => {
    const createId = vi
      .fn<() => string>()
      .mockReturnValueOnce("lead-1")
      .mockReturnValueOnce("lead-2");

    const payload = buildLeadSubmitPayload(BASE_VN_QUOTE_VALUES, {
      locale: "vi",
      region: "vn",
      source: "quoteForm",
      productId: 12,
    });

    const first = resolveLeadRequestId(null, payload, createId);
    const retry = resolveLeadRequestId(first, { ...payload }, createId);
    const edited = resolveLeadRequestId(
      retry,
      { ...payload, quantity: 4 },
      createId,
    );

    expect(first.requestId).toBe("lead-1");
    expect(retry.requestId).toBe("lead-1");
    expect(edited.requestId).toBe("lead-2");
    expect(createId).toHaveBeenCalledTimes(2);
  });
});

describe("mapServerLeadErrors and parseSubmitLeadResponse", () => {
  it("maps contactRequired under phone and productId hidden errors", () => {
    expect(
      mapServerLeadErrors(
        {
          phone: ["contactRequired"],
          productId: ["Product is not visible."],
        },
        { region: "vn", hasEmail: false },
      ),
    ).toEqual({
      fieldErrors: { phone: "contactRequired" },
      productUnavailable: true,
    });

    expect(
      mapServerLeadErrors(
        {
          phone: ["contactRequired"],
        },
        { region: "international", hasEmail: false },
      ),
    ).toEqual({
      fieldErrors: { email: "emailRequired" },
      productUnavailable: false,
    });

    expect(
      mapServerLeadErrors(
        {
          Phone: ["Invalid phone"],
          Email: ["Invalid email"],
          CountryCode: ["Invalid country"],
        },
        { region: "international", hasEmail: true },
      ),
    ).toEqual({
      fieldErrors: {
        phone: "internationalPhoneInvalid",
        email: "emailInvalid",
        countryCode: "countryRequired",
      },
      productUnavailable: false,
    });
  });

  it("parses 204, 400, 429, and 5xx lead submission responses", () => {
    expect(parseSubmitLeadResponse(204, null)).toEqual({
      status: "submitted",
    });
    expect(
      parseSubmitLeadResponse(400, { errors: { name: ["Required"] } }),
    ).toEqual({
      status: "invalid",
      errors: { name: ["Required"] },
    });
    expect(parseSubmitLeadResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parseSubmitLeadResponse(502, null)).toEqual({
      status: "failed",
    });
  });
});
