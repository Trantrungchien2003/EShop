"use client";

import type { MouseEvent } from "react";
import { cn } from "cn";
import { CircleUserRoundIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { getAccountHref, getSignInHref } from "@/lib/account/account-paths";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import type { Locale } from "@/lib/i18n/locales";

export type AccountLinkLabels = {
  signIn: string;
  register: string;
  account: string;
  signInOrRegister: string;
};

type AccountLinkProps = {
  locale: Locale;
  labels: AccountLinkLabels;
};

const LINK_CLASS =
  "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg px-2 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none motion-reduce:transition-none sm:min-h-10 sm:min-w-10 lg:px-2.5";

/**
 * "Sign in / Register" for guests and "Account" for a signed-in customer. Only the browser knows the session, so
 * pages stay static; until the API answers, the guest link keeps its place without showing.
 */
export function AccountLink({ locale, labels }: AccountLinkProps) {
  const session = useCustomerSession();
  const router = useRouter();

  if (session.status === "signedIn") {
    return (
      <Link
        href={getAccountHref(locale)}
        aria-label={labels.account}
        className={LINK_CLASS}
      >
        <CircleUserRoundIcon className="size-5" aria-hidden="true" />
        <span className="hidden lg:inline" aria-hidden="true">
          {labels.account}
        </span>
      </Link>
    );
  }

  // Comes back to this page after signing in. Read on click, because the server does not render the query.
  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    router.push(
      getSignInHref(
        locale,
        "sign-in",
        window.location.pathname + window.location.search,
      ),
    );
  }

  return (
    <Link
      href={getSignInHref(locale, "sign-in")}
      aria-label={labels.signInOrRegister}
      onClick={handleClick}
      className={cn(LINK_CLASS, session.status === "loading" && "invisible")}
    >
      <UserRoundIcon className="size-5" aria-hidden="true" />
      <span className="hidden lg:inline" aria-hidden="true">
        {labels.signIn}
        <span className="hidden xl:inline"> / {labels.register}</span>
      </span>
    </Link>
  );
}
