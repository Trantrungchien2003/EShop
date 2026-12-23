import { describe, expect, it } from "vitest";

import {
  readDiscountCodeDeleteError,
  readDiscountCodeSaveErrors,
} from "./discount-code-messages";
import {
  validateDiscountCodeForm,
  type DiscountCodeFormValues,
} from "./discount-code-validation";

const BASE_PERCENT_VALUES: DiscountCodeFormValues = {
  code: "  tet_2027 ",
  kind: "percent",
  percent: "15",
  amountVnd: "",
  amountUsd: "",
  minOrderVnd: "1000000",
  minOrderUsd: "40.50",
  startInput: "2027-01-01T00:00",
  endInput: "2027-01-31T23:59",
  maxUses: "100",
  isActive: true,
  note: "  Khuyến mãi đầu năm  ",
};

describe("validateDiscountCodeForm", () => {
  it("normalizes and builds a valid percent discount code payload", () => {
    const result = validateDiscountCodeForm(BASE_PERCENT_VALUES);
    expect(result).toEqual({
      ok: true,
      payload: {
        code: "TET_2027",
        kind: "percent",
        percent: 15,
        amountVnd: null,
        amountUsd: null,
        minOrderVnd: 1000000,
        minOrderUsd: 40.5,
        startAt: "2027-01-01T00:00:00+07:00",
        endAt: "2027-01-31T23:59:00+07:00",
        maxUses: 100,
        isActive: true,
        note: "Khuyến mãi đầu năm",
      },
    });
  });

  it("builds a valid amount discount code payload with VND only, USD only, or both", () => {
    const vndOnly = validateDiscountCodeForm({
      ...BASE_PERCENT_VALUES,
      kind: "amount",
      percent: "15",
      amountVnd: "200000",
      amountUsd: "",
      minOrderVnd: "",
      minOrderUsd: "",
      maxUses: "",
      note: "",
    });
    expect(vndOnly).toEqual({
      ok: true,
      payload: {
        code: "TET_2027",
        kind: "amount",
        percent: null,
        amountVnd: 200000,
        amountUsd: null,
        minOrderVnd: null,
        minOrderUsd: null,
        startAt: "2027-01-01T00:00:00+07:00",
        endAt: "2027-01-31T23:59:00+07:00",
        maxUses: null,
        isActive: true,
        note: null,
      },
    });

    const usdOnly = validateDiscountCodeForm({
      ...BASE_PERCENT_VALUES,
      kind: "amount",
      amountVnd: "",
      amountUsd: "12.50",
    });
    expect(usdOnly.ok).toBe(true);
    if (usdOnly.ok) {
      expect(usdOnly.payload.amountVnd).toBeNull();
      expect(usdOnly.payload.amountUsd).toBe(12.5);
      expect(usdOnly.payload.percent).toBeNull();
    }
  });

  it("rejects invalid code, percent range, empty amounts, invalid money, bad time order, and long note", () => {
    const percentErrors = validateDiscountCodeForm({
      ...BASE_PERCENT_VALUES,
      code: "ab",
      percent: "91",
      minOrderVnd: "-1",
      minOrderUsd: "10.123",
      startInput: "2027-02-01T10:00",
      endInput: "2027-02-01T10:00",
      maxUses: "0",
      note: "x".repeat(501),
    });
    expect(percentErrors.ok).toBe(false);
    if (!percentErrors.ok) {
      expect(percentErrors.errors.code).toBeTruthy();
      expect(percentErrors.errors.percent).toBeTruthy();
      expect(percentErrors.errors.minOrderVnd).toBeTruthy();
      expect(percentErrors.errors.minOrderUsd).toBeTruthy();
      expect(percentErrors.errors.endAt).toBeTruthy();
      expect(percentErrors.errors.maxUses).toBeTruthy();
      expect(percentErrors.errors.note).toBeTruthy();
    }

    const amountErrors = validateDiscountCodeForm({
      ...BASE_PERCENT_VALUES,
      kind: "amount",
      amountVnd: "",
      amountUsd: "",
    });
    expect(amountErrors.ok).toBe(false);
    if (!amountErrors.ok) {
      expect(amountErrors.errors.amountVnd).toBeTruthy();
      expect(amountErrors.errors.amountUsd).toBeTruthy();
    }
  });

  it("preserves original ISO timestamps and locked code when editing a used code", () => {
    const result = validateDiscountCodeForm(
      {
        ...BASE_PERCENT_VALUES,
        code: "CHANGED",
        maxUses: "10",
      },
      {
        usedCount: 5,
        originalCode: "LOCKED10",
        originalTimes: {
          startAt: "2027-01-01T00:00:35+07:00",
          endAt: "2027-01-31T23:59:59+07:00",
          startInput: "2027-01-01T00:00",
          endInput: "2027-01-31T23:59",
        },
        version: "AAAAAQ==",
      },
    );

    expect(result).toEqual({
      ok: true,
      payload: {
        code: "LOCKED10",
        kind: "percent",
        percent: 15,
        amountVnd: null,
        amountUsd: null,
        minOrderVnd: 1000000,
        minOrderUsd: 40.5,
        startAt: "2027-01-01T00:00:35+07:00",
        endAt: "2027-01-31T23:59:59+07:00",
        maxUses: 10,
        isActive: true,
        note: "Khuyến mãi đầu năm",
        version: "AAAAAQ==",
      },
    });
  });

  it("rejects maxUses lower than usedCount when editing", () => {
    const result = validateDiscountCodeForm(
      { ...BASE_PERCENT_VALUES, maxUses: "4" },
      { usedCount: 5, originalCode: "USED5" },
    );

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.maxUses).toContain("5");
    }
  });
});

describe("readDiscountCodeSaveErrors and readDiscountCodeDeleteError", () => {
  it("maps 400 validation errors to matching form fields", () => {
    const mapped = readDiscountCodeSaveErrors({
      status: "invalid",
      fields: ["Code", "EndAt"],
      errors: {
        Code: ["Invalid code"],
        EndAt: ["Must be after startAt"],
      },
    });

    expect(mapped.outdated).toBe(false);
    expect(mapped.fields.code).toBeTruthy();
    expect(mapped.fields.endAt).toBeTruthy();
    expect(mapped.general).toBeTruthy();
  });

  it("maps 409 duplicate code and 412 outdated version", () => {
    const duplicate = readDiscountCodeSaveErrors({
      status: "duplicate",
      fields: ["code"],
    });
    expect(duplicate.outdated).toBe(false);
    expect(duplicate.fields.code).toBeTruthy();

    const outdated = readDiscountCodeSaveErrors({ status: "outdated" });
    expect(outdated.outdated).toBe(true);
    expect(outdated.general).toBeTruthy();
  });

  it("maps DELETE 409 inUse to an explanation that the code can only be disabled", () => {
    const message = readDiscountCodeDeleteError({
      status: "conflict",
      reason: "inUse",
      data: { reason: "inUse" },
    });
    expect(message).toContain("tắt");
  });
});
