"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ChevronRightIcon, HeartIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { EmailConfirmationNotice } from "@/components/email-confirmation-notice";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/account/account-api";
import {
  getAccountHref,
  getSignInHref,
  getWishlistHref,
} from "@/lib/account/account-paths";
import { loadFullPage } from "@/lib/account/load-full-page";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

import type { AccountLabels } from "../types";
import { AccountSkeleton } from "./account-skeleton";
import { ChangePasswordForm } from "./change-password-form";
import { DeleteAccountForm } from "./delete-account-form";
import { ProfileForm } from "./profile-form";

type AccountViewProps = {
  locale: Locale;
  labels: AccountLabels;
  orders: ReactNode;
};

export function AccountView({ locale, labels, orders }: AccountViewProps) {
  const router = useRouter();
  const session = useCustomerSession();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (session.status === "guest") {
      router.replace(getSignInHref(locale, "sign-in", getAccountHref(locale)));
    }
  }, [session.status, locale, router]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    await signOut();
    loadFullPage(`/${locale}`);
  }

  if (session.status !== "signedIn") {
    return <AccountSkeleton />;
  }

  return (
    <div className="space-y-6">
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
            {labels.accountTitle}
          </li>
        </ol>
      </nav>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {labels.accountTitle}
          </h1>
          <p className="text-sm break-words text-muted-foreground sm:text-base">
            {formatTemplate(labels.greeting, {
              name: session.customer.fullName,
            })}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={signingOut}
          onClick={handleSignOut}
          className="min-h-11 w-full cursor-pointer px-5 sm:min-h-10 sm:w-auto"
        >
          {signingOut ? labels.signingOut : labels.signOut}
        </Button>
      </div>

      {!session.customer.emailConfirmed && (
        <EmailConfirmationNotice
          locale={locale}
          email={session.customer.email}
          returnUrl={getAccountHref(locale)}
          labels={{
            ...labels.emailConfirmation,
            tooManyRequests: labels.tooManyRequests,
            sessionExpired: labels.sessionExpired,
            signIn: labels.signInTab,
            failed: labels.failed,
          }}
        />
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Link
            href={getWishlistHref(locale)}
            className="group flex items-center justify-between gap-3 tile-3d p-4 transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary-text"
                aria-hidden="true"
              >
                <HeartIcon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-foreground group-hover:text-primary-text">
                  {labels.wishlistHeading}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {labels.wishlistHint}
                </span>
              </span>
            </span>
            <ChevronRightIcon
              className="size-5 shrink-0 text-muted-foreground transition-[translate] duration-150 group-hover:translate-x-0.5 group-hover:text-primary-text motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>

          {orders}
        </div>

        <div className="min-w-0 space-y-6">
          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">
              {labels.profileHeading}
            </h2>
            <ProfileForm
              locale={locale}
              customer={session.customer}
              labels={labels}
            />
          </section>

          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">
              {labels.passwordHeading}
            </h2>
            <ChangePasswordForm locale={locale} labels={labels} />
          </section>

          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">
              {labels.deleteHeading}
            </h2>
            <DeleteAccountForm locale={locale} labels={labels} />
          </section>
        </div>
      </div>
    </div>
  );
}
