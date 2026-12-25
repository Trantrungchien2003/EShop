"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { changePassword } from "@/lib/account/account-api";
import { getAccountHref, getSignInHref } from "@/lib/account/account-paths";
import type { Locale } from "@/lib/i18n/locales";

import {
  describeErrors,
  MIN_PASSWORD_LENGTH,
  PASSWORD_MAX_LENGTH,
} from "../field-errors";
import type { AccountLabels } from "../types";
import { PasswordField } from "./password-field";

type ChangePasswordFormProps = {
  locale: Locale;
  labels: AccountLabels;
};

type PasswordFieldName = "currentPassword" | "newPassword";

type FeedbackState =
  | { kind: "saved"; seq: number }
  | { kind: "error"; message: string; sessionExpired: boolean; seq: number };

export function ChangePasswordForm({
  locale,
  labels,
}: ChangePasswordFormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<PasswordFieldName, string>>
  >({});
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const currentPasswordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (feedback?.kind === "saved") {
      statusRef.current?.focus();
    } else if (feedback?.kind === "error") {
      alertRef.current?.focus();
    }
  }, [feedback]);

  function showError(message: string, sessionExpired = false) {
    seqRef.current += 1;
    setFeedback({
      kind: "error",
      message,
      sessionExpired,
      seq: seqRef.current,
    });
  }

  function clearFieldError(field: PasswordFieldName) {
    if (fieldErrors[field]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
  }

  function focusFirstError(errors: Partial<Record<PasswordFieldName, string>>) {
    if (errors.currentPassword) {
      currentPasswordRef.current?.focus();
    } else if (errors.newPassword) {
      newPasswordRef.current?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validationErrors: Partial<Record<PasswordFieldName, string>> = {};

    if (currentPassword.length === 0) {
      validationErrors.currentPassword = labels.errors.passwordRequired;
    }

    if (newPassword.length === 0) {
      validationErrors.newPassword = labels.errors.passwordRequired;
    } else if (newPassword.length < MIN_PASSWORD_LENGTH) {
      validationErrors.newPassword = labels.errors.passwordTooShort;
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setFeedback(null);
      focusFirstError(validationErrors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setFeedback(null);

    const result = await changePassword({
      currentPassword,
      newPassword,
    });
    setSubmitting(false);

    if (result.status === "ok") {
      setCurrentPassword("");
      setNewPassword("");
      seqRef.current += 1;
      setFeedback({ kind: "saved", seq: seqRef.current });
      return;
    }

    if (result.status === "unauthorized") {
      showError(labels.sessionExpired, true);
      return;
    }

    if (result.status === "invalid") {
      const mapped = describeErrors(result.errors, labels.errors);
      const nextErrors: Partial<Record<PasswordFieldName, string>> = {};
      if (mapped.currentPassword) {
        nextErrors.currentPassword = mapped.currentPassword;
      }
      if (mapped.newPassword) {
        nextErrors.newPassword = mapped.newPassword;
      }

      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        focusFirstError(nextErrors);
        return;
      }
    }

    if (result.status === "tooManyRequests") {
      showError(labels.tooManyRequests);
      return;
    }

    showError(labels.failed);
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <PasswordField
        ref={currentPasswordRef}
        label={labels.currentPassword}
        name="currentPassword"
        autoComplete="current-password"
        maxLength={PASSWORD_MAX_LENGTH}
        required
        disabled={submitting}
        showLabel={labels.showPassword}
        hideLabel={labels.hidePassword}
        value={currentPassword}
        error={fieldErrors.currentPassword}
        onChange={(event) => {
          setCurrentPassword(event.target.value);
          clearFieldError("currentPassword");
          if (feedback) setFeedback(null);
        }}
      />

      <PasswordField
        ref={newPasswordRef}
        label={labels.newPassword}
        name="newPassword"
        autoComplete="new-password"
        maxLength={PASSWORD_MAX_LENGTH}
        required
        disabled={submitting}
        hint={labels.passwordHint}
        showLabel={labels.showPassword}
        hideLabel={labels.hidePassword}
        value={newPassword}
        error={fieldErrors.newPassword}
        onChange={(event) => {
          setNewPassword(event.target.value);
          clearFieldError("newPassword");
          if (feedback) setFeedback(null);
        }}
      />

      {feedback?.kind === "saved" && (
        <div
          ref={statusRef}
          tabIndex={-1}
          role="status"
          className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CheckCircle2Icon
            className="mt-0.5 size-4 shrink-0 text-primary-text"
            aria-hidden="true"
          />
          <p>{labels.passwordChanged}</p>
        </div>
      )}

      {feedback?.kind === "error" && (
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
            <p>{feedback.message}</p>
          </div>
          {feedback.sessionExpired && (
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
        disabled={submitting}
        className="min-h-11 w-full cursor-pointer px-5 sm:min-h-10 sm:w-auto"
      >
        {submitting ? labels.changingPassword : labels.changePasswordSubmit}
      </Button>
    </form>
  );
}
