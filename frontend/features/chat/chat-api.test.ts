import { describe, expect, it } from "vitest";

import {
  getChatApiCurrency,
  parseChatStatusResponse,
  parseSendChatResponse,
} from "./chat-api";

describe("getChatApiCurrency", () => {
  it("maps vn to vnd and international to usd", () => {
    expect(getChatApiCurrency("vn")).toBe("vnd");
    expect(getChatApiCurrency("international")).toBe("usd");
  });
});

describe("parseChatStatusResponse", () => {
  it("returns available true with server maxMessages on 200", () => {
    expect(
      parseChatStatusResponse(200, { available: true, maxMessages: 30 }),
    ).toEqual({
      available: true,
      maxMessages: 30,
    });
  });

  it("fails closed on false, invalid payload, or error status", () => {
    expect(
      parseChatStatusResponse(200, { available: false, maxMessages: 30 }),
    ).toEqual({
      available: false,
      maxMessages: 30,
    });
    expect(parseChatStatusResponse(503, { available: true })).toEqual({
      available: false,
      maxMessages: 30,
    });
    expect(parseChatStatusResponse(200, null)).toEqual({
      available: false,
      maxMessages: 30,
    });
  });
});

describe("parseSendChatResponse", () => {
  it("parses a 200 reply with products and handoff", () => {
    const result = parseSendChatResponse(200, {
      sessionId: "11111111-2222-4333-8444-555555555555",
      reply: "Bạn xem mẫu máy in tem /vi/products/xp-350b nhé.",
      products: [
        {
          id: 5,
          sku: "XP-350B",
          name: "Máy in tem XP-350B",
          slug: "xp-350b",
          imageUrl: "/images/products/xp-350b/1.webp",
          priceVnd: 1150000,
          priceUsd: 49,
          isQuoteOnly: false,
          inStock: true,
          sale: null,
        },
      ],
      handoff: {
        reason: "bulkOrder",
        summary: "Khách cần báo giá 20 máy POS",
      },
      remainingMessages: 29,
    });

    expect(result).toEqual({
      status: "ok",
      data: {
        sessionId: "11111111-2222-4333-8444-555555555555",
        reply: "Bạn xem mẫu máy in tem /vi/products/xp-350b nhé.",
        products: [
          {
            id: 5,
            sku: "XP-350B",
            name: "Máy in tem XP-350B",
            slug: "xp-350b",
            imageUrl: "/images/products/xp-350b/1.webp",
            priceVnd: 1150000,
            priceUsd: 49,
            isQuoteOnly: false,
            inStock: true,
            sale: null,
          },
        ],
        handoff: {
          reason: "bulkOrder",
          summary: "Khách cần báo giá 20 máy POS",
        },
        remainingMessages: 29,
      },
    });
  });

  it("distinguishes 429 messageLimit from per-minute rate limit", () => {
    expect(parseSendChatResponse(429, { reason: "messageLimit" })).toEqual({
      status: "messageLimit",
    });
    expect(parseSendChatResponse(429, {})).toEqual({ status: "rateLimited" });
    expect(parseSendChatResponse(429, null)).toEqual({ status: "rateLimited" });
  });

  it("maps 400 validation errors and 503/5xx unavailability", () => {
    expect(
      parseSendChatResponse(400, { errors: { message: ["Too long"] } }),
    ).toEqual({
      status: "invalid",
      errors: { message: ["Too long"] },
    });
    expect(parseSendChatResponse(503, { reason: "unavailable" })).toEqual({
      status: "unavailable",
    });
    expect(parseSendChatResponse(500, null)).toEqual({ status: "unavailable" });
  });

  it("parses repair handoff reason", () => {
    const result = parseSendChatResponse(200, {
      sessionId: "11111111-2222-4333-8444-555555555555",
      reply: "Bạn hãy bấm nút bên dưới để mở form yêu cầu sửa chữa nhé.",
      products: [],
      handoff: {
        reason: "repair",
        summary: "Máy in Xprinter Q200 bị đèn đỏ không in được",
      },
      remainingMessages: 28,
    });

    expect(result).toEqual({
      status: "ok",
      data: {
        sessionId: "11111111-2222-4333-8444-555555555555",
        reply: "Bạn hãy bấm nút bên dưới để mở form yêu cầu sửa chữa nhé.",
        products: [],
        handoff: {
          reason: "repair",
          summary: "Máy in Xprinter Q200 bị đèn đỏ không in được",
        },
        remainingMessages: 28,
      },
    });
  });
});
