import { describe, expect, it } from "vitest";

import {
  isSafePaymentUrl,
  normalizeVnPayReturnQuery,
  parseCreateVnPayPaymentResponse,
  parseVnPayReturnResponse,
  parseVnPayStatusResponse,
} from "./vnpay-api";

describe("isSafePaymentUrl", () => {
  it("accepts http and https payment URLs", () => {
    expect(
      isSafePaymentUrl(
        "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_Amount=100000",
      ),
    ).toBe(true);
    expect(isSafePaymentUrl("http://localhost:5180/fake-vnpay")).toBe(true);
  });

  it("rejects empty, relative, or unsafe scheme URLs", () => {
    expect(isSafePaymentUrl("")).toBe(false);
    expect(isSafePaymentUrl("   ")).toBe(false);
    expect(isSafePaymentUrl("/vi/checkout")).toBe(false);
    expect(isSafePaymentUrl("javascript:alert(1)")).toBe(false);
    expect(isSafePaymentUrl(null)).toBe(false);
  });
});

describe("parseVnPayStatusResponse", () => {
  it("returns true only for 200 with enabled=true", () => {
    expect(parseVnPayStatusResponse(200, { enabled: true })).toBe(true);
    expect(parseVnPayStatusResponse(200, { enabled: false })).toBe(false);
    expect(parseVnPayStatusResponse(200, { enabled: "true" })).toBe(false);
    expect(parseVnPayStatusResponse(503, { enabled: true })).toBe(false);
    expect(parseVnPayStatusResponse(200, null)).toBe(false);
  });
});

describe("parseCreateVnPayPaymentResponse", () => {
  it("maps 200 with valid paymentUrl to ready", () => {
    expect(
      parseCreateVnPayPaymentResponse(200, {
        paymentUrl: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?a=1",
      }),
    ).toEqual({
      status: "ready",
      paymentUrl: "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?a=1",
    });
  });

  it("rejects 200 with missing or unsafe paymentUrl", () => {
    expect(
      parseCreateVnPayPaymentResponse(200, {
        paymentUrl: "javascript:void(0)",
      }),
    ).toEqual({ status: "failed" });
    expect(parseCreateVnPayPaymentResponse(200, {})).toEqual({
      status: "failed",
    });
  });

  it("maps 404, 409, 429, and 5xx responses", () => {
    expect(parseCreateVnPayPaymentResponse(404, null)).toEqual({
      status: "notFound",
    });
    expect(
      parseCreateVnPayPaymentResponse(409, { reason: "notPayable" }),
    ).toEqual({ status: "notPayable" });
    expect(parseCreateVnPayPaymentResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parseCreateVnPayPaymentResponse(500, null)).toEqual({
      status: "failed",
    });
  });
});

describe("normalizeVnPayReturnQuery and parseVnPayReturnResponse", () => {
  it("strips leading question marks and whitespace", () => {
    expect(
      normalizeVnPayReturnQuery("?vnp_ResponseCode=00&vnp_TxnRef=ABC"),
    ).toBe("vnp_ResponseCode=00&vnp_TxnRef=ABC");
    expect(normalizeVnPayReturnQuery("  vnp_ResponseCode=00  ")).toBe(
      "vnp_ResponseCode=00",
    );
    expect(normalizeVnPayReturnQuery("?")).toBe("");
  });

  it("maps paid, failed, pending, and invalid return results", () => {
    expect(
      parseVnPayReturnResponse(200, {
        status: "paid",
        orderCode: "ES261221K7QF2",
      }),
    ).toEqual({
      status: "ok",
      outcome: "paid",
      orderCode: "ES261221K7QF2",
    });

    expect(
      parseVnPayReturnResponse(200, {
        status: "failed",
        orderCode: "ES261221K7QF2",
      }),
    ).toEqual({
      status: "ok",
      outcome: "failed",
      orderCode: "ES261221K7QF2",
    });

    expect(
      parseVnPayReturnResponse(200, { status: "pending", orderCode: null }),
    ).toEqual({
      status: "ok",
      outcome: "pending",
      orderCode: null,
    });

    expect(
      parseVnPayReturnResponse(200, { status: "invalid", orderCode: null }),
    ).toEqual({
      status: "ok",
      outcome: "invalid",
      orderCode: null,
    });
  });

  it("maps 400 to invalid, 429 to tooManyRequests, and unknown bodies to failed", () => {
    expect(
      parseVnPayReturnResponse(400, { errors: { query: ["Req"] } }),
    ).toEqual({
      status: "ok",
      outcome: "invalid",
      orderCode: null,
    });
    expect(parseVnPayReturnResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parseVnPayReturnResponse(200, { status: "unknown" })).toEqual({
      status: "failed",
    });
    expect(parseVnPayReturnResponse(503, null)).toEqual({ status: "failed" });
  });
});
