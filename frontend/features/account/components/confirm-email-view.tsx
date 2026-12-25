"use client";

import { useEffect, useRef, useState } from "react";
import { AlertTriangleIcon, CheckCircle2Icon, Loader2Icon } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  confirmEmail,
  resendConfirmationEmail,
  type AccountResult,
} from "@/lib/account/account-api";
import { getSignInHref } from "@/lib/account/account-paths";
import { markEmailConfirmed } from "@/lib/account/customer-session";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

import type { AccountLabels } from "../types";

type ConfirmEmailViewProps = {
  locale: Locale;
  labels: AccountLabels;
};

type ConfirmState =
  | { kind: "confirming" }
  | { kind: "confirmed" }
  | { kind: "invalid" }
  | { kind: "missing" }
  | { kind: "tooManyRequests" }
  | { kind: "failed" };

type ResendFeedback =
  | { kind: "sent" }
  | { kind: "error"; message: string; sessionExpired: boolean };

export function ConfirmEmailView({ locale, labels }: ConfirmEmailViewProps) {
  const session = useCustomerSession();
  const [state, setState] = useState<ConfirmState>({ kind: "confirming" });
  const [retryCount, setRetryCount] = useState(0);
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<ResendFeedback | null>(
    null,
  );

  const parsedRef = useRef<{ email: string; token: string } | null>(null);
  const confirmRequestRef = useRef<Promise<AccountResult> | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (parsedRef.current === null) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      parsedRef.current = {
        email: params.get("email")?.trim() ?? "",
        token: params.get("token")?.trim() ?? "",
      };
      window.history.replaceState(null, "", window.location.pathname);
    }

    const { email, token } = parsedRef.current;
    let cancelled = false;

    if (!email || !token) {
      queueMicrotask(() => {
        if (!cancelled) {
          setState({ kind: "missing" });
        }
      });
      return () => {
        cancelled = true;
      };
    }

    confirmRequestRef.current ??= confirmEmail({ email, token });
    void confirmRequestRef.current.then((result) => {
      if (cancelled) return;

      if (result.status === "ok") {
        markEmailConfirmed(email);
        setState({ kind: "confirmed" });
        return;
      }

      if (result.status === "invalid") {
        setState({ kind: "invalid" });
        return;
      }

      if (result.status === "tooManyRequests") {
        setState({ kind: "tooManyRequests" });
        return;
      }

      setState({ kind: "failed" });
    });

    return () => {
      cancelled = true;
    };
  }, [retryCount]);

  useEffect(() => {
    if (state.kind !== "confirming") {
      resultRef.current?.focus();
    }
  }, [state]);

  function handleRetry() {
    confirmRequestRef.current = null;
    setState({ kind: "confirming" });
    setRetryCount((count) => count + 1);
  }

  async function handleResend() {
    if (resending) return;

    setResending(true);
    setResendFeedback(null);

    const result = await resendConfirmationEmail({ language: locale });
    setResending(false);

    if (result.status === "ok") {
      setResendFeedback({ kind: "sent" });
      return;
    }

    if (result.status === "unauthorized") {
      setResendFeedback({
        kind: "error",
        message: labels.sessionExpired,
        sessionExpired: true,
      });
      return;
    }

    if (result.status === "tooManyRequests") {
      setResendFeedback({
        kind: "error",
        message: labels.tooManyRequests,
        sessionExpired: false,
      });
      return;
    }

    setResendFeedback({
      kind: "error",
      message: labels.failed,
      sessionExpired: false,
    });
  }

  if (state.kind === "confirming") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-foreground"
      >
        <Loader2Icon
          className="mt-0.5 size-5 shrink-0 animate-spin text-primary-text motion-reduce:animate-none"
          aria-hidden="true"
        />
        <p className="min-w-0">{labels.confirmEmailChecking}</p>
      </div>
    );
  }

  if (state.kind === "confirmed") {
    return (
      <div className="space-y-4">
        <div
          ref={resultRef}
          tabIndex={-1}
          role="status"
          className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CheckCircle2Icon
            className="mt-0.5 size-5 shrink-0 text-primary-text"
            aria-hidden="true"
          />
          <p className="min-w-0">{labels.confirmEmailDone}</p>
        </div>

        <div className="space-y-2.5">
          <Link
            href={`/${locale}`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "min-h-11 w-full px-6 text-base font-semibold",
            )}
          >
            {labels.confirmEmailContinueShopping}
          </Link>

          <Link
            href={`/${locale}/checkout`}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "min-h-11 w-full px-6",
            )}
          >
            {labels.confirmEmailGoToCheckout}
          </Link>
        </div>
      </div>
    );
  }

  if (state.kind === "tooManyRequests" || state.kind === "failed") {
    return (
      <div className="space-y-4">
        <div
          ref={resultRef}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-5 shrink-0"
            aria-hidden="true"
          />
          <p className="min-w-0">
            {state.kind === "tooManyRequests"
              ? labels.tooManyRequests
              : labels.failed}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={handleRetry}
          className="min-h-11 w-full cursor-pointer px-6"
        >
          {labels.retry}
        </Button>
      </div>
    );
  }

  const isMissing = state.kind === "missing";
  const showResend =
    session.status === "signedIn" &&
    (!isMissing || !session.customer.emailConfirmed);

  return (
    <div className="space-y-4">
      <div
        ref={resultRef}
        tabIndex={-1}
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <AlertTriangleIcon
          className="mt-0.5 size-5 shrink-0"
          aria-hidden="true"
        />
        <p className="min-w-0">
          {isMissing
            ? labels.confirmEmailMissingLink
            : labels.confirmEmailInvalidLink}
        </p>
      </div>

      {showResend && (
        <div className="space-y-3">
          <Button
            type="button"
            size="lg"
            disabled={resending}
            onClick={handleResend}
            className="min-h-11 w-full cursor-pointer px-6 text-base font-semibold"
          >
            {resending
              ? labels.emailConfirmation.resending
              : labels.emailConfirmation.resend}
          </Button>

          {resendFeedback?.kind === "sent" && (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-sm text-foreground"
            >
              <CheckCircle2Icon
                className="mt-0.5 size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <p className="min-w-0">{labels.emailConfirmation.resent}</p>
            </div>
          )}

          {resendFeedback?.kind === "error" && (
            <div
              role="alert"
              className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm font-medium text-destructive"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangleIcon
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <p className="min-w-0">{resendFeedback.message}</p>
              </div>
              {resendFeedback.sessionExpired && (
                <div className="pl-6">
                  <Link
                    href={getSignInHref(locale, "sign-in")}
                    className="inline-flex min-h-11 items-center font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                  >
                    {labels.signInTab}
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {session.status === "signedIn" &&
        isMissing &&
        session.customer.emailConfirmed && (
          <Link
            href={`/${locale}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "min-h-11 w-full px-6",
            )}
          >
            {labels.confirmEmailContinueShopping}
          </Link>
        )}

      {session.status === "guest" && (
        <div className="space-y-3">
          {!isMissing && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {labels.confirmEmailSignInHint}
            </p>
          )}
          <Link
            href={getSignInHref(locale, "sign-in")}
            className={cn(
              buttonVariants({
                variant: isMissing ? "outline" : "default",
                size: "lg",
              }),
              "min-h-11 w-full px-6 text-base font-semibold",
            )}
          >
            {labels.signInTab}
          </Link>
        </div>
      )}
    </div>
  );
}
