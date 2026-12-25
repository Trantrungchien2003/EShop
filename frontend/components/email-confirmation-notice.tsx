"use client";

import { useState } from "react";
import { AlertTriangleIcon, CheckCircle2Icon, MailIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { resendConfirmationEmail } from "@/lib/account/account-api";
import { getSignInHref } from "@/lib/account/account-paths";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

export type EmailConfirmationNoticeLabels = {
  heading: string;
  description: string;
  resend: string;
  resending: string;
  resent: string;
  tooManyRequests: string;
  sessionExpired: string;
  signIn: string;
  failed: string;
};

type EmailConfirmationNoticeProps = {
  locale: Locale;
  email: string;
  returnUrl?: string;
  labels: EmailConfirmationNoticeLabels;
  headingAs?: "h2" | "p";
  className?: string;
};

type Feedback =
  | { kind: "sent" }
  | { kind: "error"; message: string; sessionExpired: boolean };

export function EmailConfirmationNotice({
  locale,
  email,
  returnUrl,
  labels,
  headingAs = "h2",
  className,
}: EmailConfirmationNoticeProps) {
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [descriptionBefore, descriptionAfter = ""] =
    labels.description.split("{email}");

  async function handleResend() {
    if (sending) return;

    setSending(true);
    setFeedback(null);

    const result = await resendConfirmationEmail({ language: locale });
    setSending(false);

    if (result.status === "ok") {
      setFeedback({ kind: "sent" });
      return;
    }

    if (result.status === "unauthorized") {
      setFeedback({
        kind: "error",
        message: labels.sessionExpired,
        sessionExpired: true,
      });
      return;
    }

    if (result.status === "tooManyRequests") {
      setFeedback({
        kind: "error",
        message: labels.tooManyRequests,
        sessionExpired: false,
      });
      return;
    }

    setFeedback({
      kind: "error",
      message: labels.failed,
      sessionExpired: false,
    });
  }

  return (
    <section
      aria-label={headingAs === "p" ? labels.heading : undefined}
      className={cn(
        "space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <MailIcon
          className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-1.5">
          {headingAs === "h2" ? (
            <h2 className="text-base font-semibold">{labels.heading}</h2>
          ) : (
            <p className="text-base font-semibold">{labels.heading}</p>
          )}
          <p className="text-sm leading-relaxed break-words">
            {descriptionBefore}
            {email && (
              <strong className="font-semibold [overflow-wrap:anywhere]">
                {email}
              </strong>
            )}
            {descriptionAfter}
          </p>
        </div>
      </div>

      <div>
        <Button
          type="button"
          variant="outline"
          disabled={sending}
          onClick={handleResend}
          className="min-h-11 w-full cursor-pointer bg-card px-5 text-foreground hover:bg-muted sm:min-h-10 sm:w-auto"
        >
          {sending ? labels.resending : labels.resend}
        </Button>
      </div>

      {feedback?.kind === "sent" && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-primary/30 bg-card px-3.5 py-2.5 text-sm text-foreground"
        >
          <CheckCircle2Icon
            className="mt-0.5 size-4 shrink-0 text-primary-text"
            aria-hidden="true"
          />
          <p className="min-w-0">{labels.resent}</p>
        </div>
      )}

      {feedback?.kind === "error" && (
        <div
          role="alert"
          className="space-y-2 rounded-lg border border-destructive/30 bg-card px-3.5 py-2.5 text-sm font-medium text-destructive"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangleIcon
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p className="min-w-0">{feedback.message}</p>
          </div>
          {feedback.sessionExpired && (
            <div className="pl-6">
              <Link
                href={getSignInHref(locale, "sign-in", returnUrl)}
                className="inline-flex min-h-11 items-center font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
              >
                {labels.signIn}
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
