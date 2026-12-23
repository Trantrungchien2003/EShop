import { describe, expect, it } from "vitest";

import {
  clearDiscountCode,
  DISCOUNT_CODE_STORAGE_KEY,
  MAX_DISCOUNT_CODE_LENGTH,
  normalizeDiscountCode,
  readDiscountCode,
  writeDiscountCode,
  type SessionStorageLike,
} from "./discount-code-storage";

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
    removeItem(key) {
      data.delete(key);
    },
  };
}

describe("discount-code-storage", () => {
  it("normalizes codes by trimming, uppercasing, and capping at 30 chars", () => {
    expect(normalizeDiscountCode("  tet_2027  ")).toBe("TET_2027");
    expect(normalizeDiscountCode("a".repeat(45))).toBe(
      "A".repeat(MAX_DISCOUNT_CODE_LENGTH),
    );
  });

  it("writes, reads, and clears a discount code in sessionStorage", () => {
    const storage = createFakeStorage();

    expect(writeDiscountCode("  sale-10 ", storage)).toBe(true);
    expect(storage.data.get(DISCOUNT_CODE_STORAGE_KEY)).toBe("SALE-10");
    expect(readDiscountCode(storage)).toBe("SALE-10");

    expect(clearDiscountCode(storage)).toBe(true);
    expect(readDiscountCode(storage)).toBeNull();
  });

  it("clears storage when writing a blank code and ignores blank stored values", () => {
    const storage = createFakeStorage({
      [DISCOUNT_CODE_STORAGE_KEY]: "OLD10",
    });

    expect(writeDiscountCode("   ", storage)).toBe(true);
    expect(storage.data.has(DISCOUNT_CODE_STORAGE_KEY)).toBe(false);

    storage.data.set(DISCOUNT_CODE_STORAGE_KEY, "   ");
    expect(readDiscountCode(storage)).toBeNull();
  });

  it("tolerates blocked or missing sessionStorage without throwing", () => {
    const blocked: SessionStorageLike = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("QuotaExceededError");
      },
      removeItem() {
        throw new Error("SecurityError");
      },
    };

    expect(readDiscountCode(blocked)).toBeNull();
    expect(writeDiscountCode("SAVE10", blocked)).toBe(false);
    expect(clearDiscountCode(blocked)).toBe(false);

    expect(readDiscountCode(null)).toBeNull();
    expect(writeDiscountCode("SAVE10", null)).toBe(false);
    expect(clearDiscountCode(null)).toBe(false);
  });
});
