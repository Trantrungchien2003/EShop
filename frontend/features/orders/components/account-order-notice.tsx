"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { getOrder } from "@/lib/account/account-api";
import { getAccountOrderHref } from "@/lib/account/account-paths";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import type { Locale } from "@/lib/i18n/locales";

type AccountOrderNoticeProps = {
  locale: Locale;
  code: string;
  labels: { orderSaved: string; viewInAccount: string };
};

/**
 * Tells a signed-in customer that the order is in their account. It asks the API first, because the customer may have
 * signed in only after placing the order as a guest.
 */
export function AccountOrderNotice({
  locale,
  code,
  labels,
}: AccountOrderNoticeProps) {
  const session = useCustomerSession();
  const isSignedIn = session.status === "signedIn";
  const [savedCode, setSavedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;

    let cancelled = false;
    void getOrder(code).then((result) => {
      if (!cancelled && result.status === "ok") setSavedCode(code);
    });
    return () => {
      cancelled = true;
    };
  }, [code, isSignedIn]);

  if (!isSignedIn || savedCode !== code) return null;

  return (
    <p className="text-sm leading-relaxed text-foreground">
      {labels.orderSaved}{" "}
      <Link
        href={getAccountOrderHref(locale, code)}
        className="font-medium text-primary-text underline underline-offset-4 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {labels.viewInAccount}
      </Link>
    </p>
  );
}
