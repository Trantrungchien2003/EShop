import type { ReactNode } from "react";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

import type { AccountLabels } from "../types";
import { AuthTabs } from "./auth-tabs";

type AuthCardProps = {
  locale: Locale;
  tab?: "sign-in" | "register";
  title: string;
  description: string;
  labels: AccountLabels;
  children: ReactNode;
};

export function AuthCard({
  locale,
  tab,
  title,
  description,
  labels,
  children,
}: AuthCardProps) {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-2">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {title}
          </li>
        </ol>
      </nav>

      <div className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6">
        {tab && <AuthTabs locale={locale} tab={tab} labels={labels} />}

        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          {description && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>

        {children}
      </div>
    </div>
  );
}
