import { describe, expect, it } from "vitest";

import type { OrderTracking } from "@/lib/orders/types";

import { parseOrderLookupResponse } from "./lookup-order";
import { buildOrderSteps } from "./order-steps";

const SAMPLE_ORDER: OrderTracking = {
  code: "DH261221-0001",
  status: "confirmed",
  createdAt: "2026-12-21T07:00:00Z",
  language: "vi",
  currency: "vnd",
  paymentMethod: "bankTransfer",
  paymentStatus: "unpaid",
  items: [],
  itemsTotal: 1500000,
  shippingFee: null,
  discountCode: null,
  discountAmount: 0,
  total: 1500000,
  amountDue: 1500000,
  history: [
    { status: "new", at: "2026-12-21T07:00:00Z" },
    { status: "confirmed", at: "2026-12-21T08:30:00Z" },
  ],
  bankTransfer: null,
  canPayOnline: false,
};

describe("buildOrderSteps", () => {
  it("marks reached, current, and upcoming steps for an active order", () => {
    const result = buildOrderSteps("shipping", [
      { status: "new", at: "2026-12-21T07:00:00Z" },
      { status: "confirmed", at: "2026-12-21T08:00:00Z" },
      { status: "shipping", at: "2026-12-21T10:15:00Z" },
    ]);

    expect(result).toEqual({
      kind: "active",
      steps: [
        { status: "new", state: "completed", at: "2026-12-21T07:00:00Z" },
        {
          status: "confirmed",
          state: "completed",
          at: "2026-12-21T08:00:00Z",
        },
        { status: "shipping", state: "current", at: "2026-12-21T10:15:00Z" },
        { status: "completed", state: "upcoming", at: null },
      ],
    });
  });

  it("handles a newly placed order and a completed order", () => {
    const placed = buildOrderSteps("new", [
      { status: "new", at: "2026-12-21T07:00:00Z" },
    ]);
    expect(placed.kind).toBe("active");
    if (placed.kind === "active") {
      expect(placed.steps.map((step) => step.state)).toEqual([
        "current",
        "upcoming",
        "upcoming",
        "upcoming",
      ]);
    }

    const completed = buildOrderSteps("completed", [
      { status: "new", at: "2026-12-21T07:00:00Z" },
      { status: "confirmed", at: "2026-12-21T08:00:00Z" },
      { status: "shipping", at: "2026-12-21T09:00:00Z" },
      { status: "completed", at: "2026-12-22T04:00:00Z" },
    ]);
    expect(completed.kind).toBe("active");
    if (completed.kind === "active") {
      expect(completed.steps.map((step) => step.state)).toEqual([
        "completed",
        "completed",
        "completed",
        "current",
      ]);
      expect(completed.steps[3].at).toBe("2026-12-22T04:00:00Z");
    }
  });

  it("shows cancelled orders on their own with cancellation time and history", () => {
    const history = [
      { status: "new" as const, at: "2026-12-21T07:00:00Z" },
      { status: "confirmed" as const, at: "2026-12-21T08:00:00Z" },
      { status: "cancelled" as const, at: "2026-12-21T09:30:00Z" },
    ];

    expect(buildOrderSteps("cancelled", history)).toEqual({
      kind: "cancelled",
      cancelledAt: "2026-12-21T09:30:00Z",
      history,
    });
  });
});

describe("parseOrderLookupResponse", () => {
  it("maps 200, 404, 429, and 5xx responses", () => {
    expect(parseOrderLookupResponse(200, SAMPLE_ORDER)).toEqual({
      status: "found",
      order: SAMPLE_ORDER,
    });
    expect(parseOrderLookupResponse(404, null)).toEqual({
      status: "notFound",
    });
    expect(parseOrderLookupResponse(429, null)).toEqual({
      status: "tooManyRequests",
    });
    expect(parseOrderLookupResponse(500, null)).toEqual({ status: "failed" });
  });
});
