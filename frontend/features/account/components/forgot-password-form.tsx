"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/text-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { requestPasswordReset } from "@/lib/account/account-api";
import { isValidEmail, MAX_EMAIL_LENGTH } from "@/lib/contact-validation";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

import { describeErrors } from "../field-errors";
import type { AccountLabels } from "../types";

type ForgotPasswordFormProps = {
  locale: Locale;
  labels: AccountLabels;
};

type AlertState = {
  message: string;
  seq: number;
};

export function ForgotPasswordForm({
  locale,
  labels,
}: ForgotPasswordFormProps) {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (sent) {
      statusRef.current?.focus();
    }
  }, [sent]);

  useEffect(() => {
    if (alert) {
      alertRef.current?.focus();
    }
  }, [alert]);

  function showAlert(message: string) {
    seqRef.current += 1;
    setAlert({ message, seq: seqRef.current });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError(labels.errors.emailRequired);
      setAlert(null);
      emailRef.current?.focus();
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setEmailError(labels.errors.emailInvalid);
      setAlert(null);
      emailRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setEmailError(null);
    setAlert(null);

    const result = await requestPasswordReset({
      email: trimmedEmail,
      language: locale,
    });
    setSubmitting(false);

    if (result.status === "ok") {
      setSent(true);
      return;
    }

    if (result.status === "tooManyRequests") {
      showAlert(labels.tooManyRequests);
      return;
    }

    if (result.status === "invalid") {
      const mapped = describeErrors(result.errors, labels.errors);
      showAlert(mapped.email ?? labels.failed);
      return;
    }

    showAlert(labels.failed);
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <div
          ref={statusRef}
          tabIndex={-1}
          role="status"
          className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm leading-relaxed text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CheckCircle2Icon
            className="mt-0.5 size-5 shrink-0 text-primary-text"
            aria-hidden="true"
          />
          <p>{labels.forgotSent}</p>
        </div>

        <Link
          href={`/${locale}/sign-in`}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "min-h-11 w-full px-6",
          )}
        >
          {labels.backToSignIn}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {alert && (
        <div
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-5 shrink-0"
            aria-hidden="true"
          />
          <p>{alert.message}</p>
        </div>
      )}

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="space-y-4"
      >
        <TextField
          ref={emailRef}
          label={labels.email}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={MAX_EMAIL_LENGTH}
          required
          disabled={submitting}
          placeholder={labels.emailPlaceholder}
          value={email}
          error={emailError}
          className="h-11 text-base sm:h-10 md:text-sm"
          onChange={(event) => {
            setEmail(event.target.value);
            if (emailError) setEmailError(null);
            if (alert) setAlert(null);
          }}
        />

        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="min-h-11 w-full cursor-pointer px-6 text-base font-semibold"
        >
          {submitting ? labels.forgotSending : labels.forgotSubmit}
        </Button>
      </form>

      <p className="text-center text-sm">
        <Link
          href={`/${locale}/sign-in`}
          className="font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {labels.backToSignIn}
        </Link>
      </p>
    </div>
  );
}
