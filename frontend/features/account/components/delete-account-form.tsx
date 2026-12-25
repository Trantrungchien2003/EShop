"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { deleteAccount } from "@/lib/account/account-api";
import { getAccountHref, getSignInHref } from "@/lib/account/account-paths";
import { loadFullPage } from "@/lib/account/load-full-page";
import type { Locale } from "@/lib/i18n/locales";

import { describeErrors, PASSWORD_MAX_LENGTH } from "../field-errors";
import type { AccountLabels } from "../types";
import { PasswordField } from "./password-field";

type DeleteAccountFormProps = {
  locale: Locale;
  labels: AccountLabels;
};

type AlertState = {
  message: string;
  sessionExpired: boolean;
  seq: number;
};

export function DeleteAccountForm({ locale, labels }: DeleteAccountFormProps) {
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (alert) {
      alertRef.current?.focus();
    }
  }, [alert]);

  function showAlert(message: string, sessionExpired = false) {
    seqRef.current += 1;
    setAlert({ message, sessionExpired, seq: seqRef.current });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (password.length === 0) {
      setPasswordError(labels.errors.passwordRequired);
      setAlert(null);
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setPasswordError(null);
    setAlert(null);

    const result = await deleteAccount({ password });

    if (result.status === "ok") {
      loadFullPage(`/${locale}`);
      return;
    }

    setSubmitting(false);

    if (result.status === "unauthorized") {
      showAlert(labels.sessionExpired, true);
      return;
    }

    if (result.status === "invalid") {
      const mapped = describeErrors(result.errors, labels.errors);
      setPasswordError(mapped.password ?? labels.errors.wrongPassword);
      passwordRef.current?.focus();
      return;
    }

    if (result.status === "tooManyRequests") {
      showAlert(labels.tooManyRequests);
      return;
    }

    showAlert(labels.failed);
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <p className="text-sm leading-relaxed text-muted-foreground">
        {labels.deleteDescription}
      </p>

      <PasswordField
        ref={passwordRef}
        label={labels.deletePassword}
        name="password"
        autoComplete="current-password"
        maxLength={PASSWORD_MAX_LENGTH}
        required
        disabled={submitting}
        showLabel={labels.showPassword}
        hideLabel={labels.hidePassword}
        value={password}
        error={passwordError}
        onChange={(event) => {
          setPassword(event.target.value);
          if (passwordError) setPasswordError(null);
          if (alert) setAlert(null);
        }}
      />

      {alert && (
        <div
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3.5 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangleIcon
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{alert.message}</p>
          </div>
          {alert.sessionExpired && (
            <div className="pl-6">
              <Link
                href={getSignInHref(locale, "sign-in", getAccountHref(locale))}
                className="font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {labels.signInTab}
              </Link>
            </div>
          )}
        </div>
      )}

      <Button
        type="submit"
        variant="destructive"
        disabled={submitting}
        className="min-h-11 w-full cursor-pointer px-5 sm:min-h-10 sm:w-auto"
      >
        {submitting ? labels.deleting : labels.deleteSubmit}
      </Button>
    </form>
  );
}
