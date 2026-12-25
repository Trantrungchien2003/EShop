import { cn } from "cn";
import Link from "next/link";

import { getSignInHref } from "@/lib/account/account-paths";
import type { CustomerSession } from "@/lib/account/customer-session";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

import type { CheckoutLabels } from "../types";

type CheckoutAccountHintProps = {
  locale: Locale;
  session: CustomerSession;
  labels: CheckoutLabels["account"];
};

/** Tells a signed-in customer which account keeps the order, and offers a guest to sign in first. */
export function CheckoutAccountHint({
  locale,
  session,
  labels,
}: CheckoutAccountHintProps) {
  if (session.status === "signedIn") {
    return (
      <p className="text-sm leading-relaxed break-words text-muted-foreground">
        {formatTemplate(labels.checkoutSignedIn, {
          email: session.customer.email,
        })}
      </p>
    );
  }

  // While the session loads, the guest line keeps its place unseen, so the form does not move when it appears.
  const isLoading = session.status === "loading";
  const [before, after = ""] = labels.checkoutGuest.split("{signIn}");

  return (
    <p
      aria-hidden={isLoading || undefined}
      className={cn(
        "text-sm leading-relaxed text-muted-foreground",
        isLoading && "invisible",
      )}
    >
      {before}
      <Link
        href={getSignInHref(locale, "sign-in", `/${locale}/checkout`)}
        className="font-medium text-primary-text underline underline-offset-4 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {labels.checkoutSignInLink}
      </Link>
      {after}
    </p>
  );
}
