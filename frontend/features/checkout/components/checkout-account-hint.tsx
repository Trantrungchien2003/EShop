import type { CustomerSession } from "@/lib/account/customer-session";
import { formatTemplate } from "@/lib/format-template";

import type { CheckoutLabels } from "../types";

type CheckoutAccountHintProps = {
  session: CustomerSession;
  labels: Pick<CheckoutLabels["account"], "checkoutSignedIn">;
};

/** Tells a signed-in customer which account keeps the order. */
export function CheckoutAccountHint({
  session,
  labels,
}: CheckoutAccountHintProps) {
  if (session.status !== "signedIn") {
    return null;
  }

  return (
    <p className="text-sm leading-relaxed break-words text-muted-foreground">
      {formatTemplate(labels.checkoutSignedIn, {
        email: session.customer.email,
      })}
    </p>
  );
}
