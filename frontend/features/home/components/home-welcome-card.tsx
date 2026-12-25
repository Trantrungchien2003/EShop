"use client";

import { CircleUserRoundIcon, PackageIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { getAccountHref, getSignInHref } from "@/lib/account/account-paths";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

export type HomeWelcomeCardLabels = {
  guestGreeting: string;
  guestHint: string;
  signedInGreeting: string;
  signIn: string;
  register: string;
  orders: string;
  account: string;
};

type HomeWelcomeCardProps = {
  locale: Locale;
  storeName: string;
  labels: HomeWelcomeCardLabels;
};

/**
 * Right-column welcome card backed by useCustomerSession().
 * Preserves returnUrl on Sign in and Register links via useSearchParams().
 */
export function HomeWelcomeCard({
  locale,
  storeName,
  labels,
}: HomeWelcomeCardProps) {
  const session = useCustomerSession();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const search = searchParams.toString();
  const currentUrl = search ? `${pathname}?${search}` : pathname;

  if (session.status === "loading") {
    return (
      <div className="space-y-3 tile-3d p-4" aria-busy="true">
        <div className="flex items-center gap-2.5">
          <div className="size-9 shrink-0 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="h-4 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-3 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="h-10 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
          <div className="h-10 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
        </div>
      </div>
    );
  }

  if (session.status === "signedIn") {
    const accountHref = getAccountHref(locale);
    return (
      <div className="space-y-3 tile-3d p-4">
        <div className="flex items-center gap-2.5">
          <span
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-primary-text"
            aria-hidden="true"
          >
            <CircleUserRoundIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">
              {formatTemplate(labels.signedInGreeting, {
                name: session.customer.fullName,
              })}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {session.customer.email}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={accountHref}
            className="button-sheen inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <PackageIcon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{labels.orders}</span>
          </Link>
          <Link
            href={accountHref}
            className="inline-flex min-h-10 items-center justify-center rounded-xl border border-input bg-card px-3 text-xs font-bold text-primary-text transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none"
          >
            <span className="truncate">{labels.account}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 tile-3d p-4">
      <div className="flex items-start gap-2.5">
        <span
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-primary-text"
          aria-hidden="true"
        >
          <UserRoundIcon className="size-5" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm leading-snug font-bold text-foreground">
            {formatTemplate(labels.guestGreeting, { store: storeName })}
          </p>
          <p className="text-xs leading-snug text-muted-foreground">
            {labels.guestHint}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link
          href={getSignInHref(locale, "sign-in", currentUrl)}
          className="button-sheen inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-3 text-xs font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          {labels.signIn}
        </Link>
        <Link
          href={getSignInHref(locale, "register", currentUrl)}
          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-input bg-card px-3 text-xs font-bold text-primary-text transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none"
        >
          {labels.register}
        </Link>
      </div>
    </div>
  );
}
