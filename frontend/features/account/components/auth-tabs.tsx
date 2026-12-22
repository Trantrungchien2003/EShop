"use client";

import { cn } from "cn";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { getSignInHref } from "@/lib/account/account-paths";
import type { Locale } from "@/lib/i18n/locales";

type AuthTabsProps = {
  locale: Locale;
  tab: "sign-in" | "register";
  labels: { tabsLabel: string; signInTab: string; registerTab: string };
};

const TAB_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9";

/**
 * Sign-in and registration as two tabs. Both keep the page to come back to, which only the browser reads from the
 * address, so that the pages stay static.
 */
export function AuthTabs({ locale, tab, labels }: AuthTabsProps) {
  const returnUrl = useSearchParams().get("returnUrl");
  const tabs = [
    { page: "sign-in", label: labels.signInTab },
    { page: "register", label: labels.registerTab },
  ] as const;

  return (
    <nav
      aria-label={labels.tabsLabel}
      className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
    >
      {tabs.map(({ page, label }) => (
        <Link
          key={page}
          href={getSignInHref(locale, page, returnUrl)}
          aria-current={tab === page ? "page" : undefined}
          className={cn(
            TAB_CLASS,
            tab === page
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
