import type {
  DiscountCodeError,
  DiscountCodeErrorReason,
} from "@/lib/cart/cart-summary";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";

export type DiscountCodeErrorLabels = Record<
  DiscountCodeErrorReason,
  string
> & {
  belowMinimumNoAmount: string;
};

/** Selects the localized customer message for a cart/order discountCodeError. */
export function getDiscountCodeErrorMessage(
  error: DiscountCodeError,
  currency: Currency,
  labels: DiscountCodeErrorLabels,
): string {
  if (error.reason === "belowMinimum") {
    if (error.minimum !== null && Number.isFinite(error.minimum)) {
      return formatTemplate(labels.belowMinimum, {
        minimum: formatPrice(error.minimum, currency),
      });
    }
    return labels.belowMinimumNoAmount;
  }

  return labels[error.reason];
}
