import { describe, expect, it } from "vitest";

import type { DiscountCodeErrorReason } from "@/lib/cart/cart-summary";
import { formatPrice } from "@/lib/format-price";
import en from "@/lib/i18n/dictionaries/en.json";
import vi from "@/lib/i18n/dictionaries/vi.json";

import { getDiscountCodeErrorMessage } from "./discount-code-error";

const ALL_REASONS: readonly DiscountCodeErrorReason[] = [
  "notFound",
  "notStarted",
  "ended",
  "usedUp",
  "belowMinimum",
  "notForCurrency",
  "notBetter",
];

describe("getDiscountCodeErrorMessage", () => {
  it("returns a distinct localized message for every reason in Vietnamese and English", () => {
    const viMessages = new Set<string>();
    const enMessages = new Set<string>();

    for (const reason of ALL_REASONS) {
      const error =
        reason === "belowMinimum"
          ? { reason, minimum: 1000000 }
          : { reason, minimum: null };

      const viText = getDiscountCodeErrorMessage(
        error,
        "VND",
        vi.checkout.discountCodeErrors,
      );
      const enText = getDiscountCodeErrorMessage(
        error,
        "USD",
        en.checkout.discountCodeErrors,
      );

      expect(viText.trim().length).toBeGreaterThan(0);
      expect(enText.trim().length).toBeGreaterThan(0);
      viMessages.add(viText);
      enMessages.add(enText);
    }

    expect(viMessages.size).toBe(ALL_REASONS.length);
    expect(enMessages.size).toBe(ALL_REASONS.length);
  });

  it("formats the minimum amount by currency for belowMinimum", () => {
    const vndMessage = getDiscountCodeErrorMessage(
      { reason: "belowMinimum", minimum: 2500000 },
      "VND",
      vi.checkout.discountCodeErrors,
    );
    expect(vndMessage).toContain(formatPrice(2500000, "VND"));

    const usdMessage = getDiscountCodeErrorMessage(
      { reason: "belowMinimum", minimum: 120.5 },
      "USD",
      en.checkout.discountCodeErrors,
    );
    expect(usdMessage).toContain(formatPrice(120.5, "USD"));
  });

  it("falls back cleanly when belowMinimum has no minimum amount", () => {
    expect(
      getDiscountCodeErrorMessage(
        { reason: "belowMinimum", minimum: null },
        "VND",
        vi.checkout.discountCodeErrors,
      ),
    ).toBe(vi.checkout.discountCodeErrors.belowMinimumNoAmount);

    expect(
      getDiscountCodeErrorMessage(
        { reason: "belowMinimum", minimum: null },
        "USD",
        en.checkout.discountCodeErrors,
      ),
    ).toBe(en.checkout.discountCodeErrors.belowMinimumNoAmount);
  });

  it("explains that current prices are already better for notBetter", () => {
    expect(
      getDiscountCodeErrorMessage(
        { reason: "notBetter", minimum: null },
        "VND",
        vi.checkout.discountCodeErrors,
      ),
    ).toContain("tốt hơn");

    expect(
      getDiscountCodeErrorMessage(
        { reason: "notBetter", minimum: null },
        "USD",
        en.checkout.discountCodeErrors,
      ),
    ).toContain("already better");
  });
});
