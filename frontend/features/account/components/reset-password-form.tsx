"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { resetPassword } from "@/lib/account/account-api";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

import {
  describeErrors,
  MIN_PASSWORD_LENGTH,
  PASSWORD_MAX_LENGTH,
} from "../field-errors";
import type { AccountLabels } from "../types";
import { PasswordField } from "./password-field";

type ResetPasswordFormProps = {
  locale: Locale;
  labels: AccountLabels;
};

type LinkState =
  { kind: "reading" } | { kind: "ready"; email: string; token: string };

type AlertState = {
  message: string;
  showRequestNewLink: boolean;
  seq: number;
};

export function ResetPasswordForm({ locale, labels }: ResetPasswordFormProps) {
  const [linkState, setLinkState] = useState<LinkState>({ kind: "reading" });
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordError, setNewPasswordError] = useState<string | null>(null);
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const parsedRef = useRef<{ email: string; token: string } | null>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const missingLinkRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (parsedRef.current === null) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      parsedRef.current = {
        email: params.get("email")?.trim() ?? "",
        token: params.get("token")?.trim() ?? "",
      };
      window.history.replaceState(null, "", window.location.pathname);
    }

    const parsed = parsedRef.current;
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) {
        setLinkState({ kind: "ready", ...parsed });
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (linkState.kind === "ready" && (!linkState.email || !linkState.token)) {
      missingLinkRef.current?.focus();
    }
  }, [linkState]);

  useEffect(() => {
    if (done) {
      statusRef.current?.focus();
    }
  }, [done]);

  useEffect(() => {
    if (alert) {
      alertRef.current?.focus();
    }
  }, [alert]);

  function showAlert(message: string, showRequestNewLink = false) {
    seqRef.current += 1;
    setAlert({ message, showRequestNewLink, seq: seqRef.current });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || linkState.kind !== "ready") return;

    if (newPassword.length === 0) {
      setNewPasswordError(labels.errors.passwordRequired);
      setAlert(null);
      newPasswordRef.current?.focus();
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setNewPasswordError(labels.errors.passwordTooShort);
      setAlert(null);
      newPasswordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    setNewPasswordError(null);
    setAlert(null);

    const result = await resetPassword({
      email: linkState.email,
      token: linkState.token,
      newPassword,
    });
    setSubmitting(false);

    if (result.status === "ok") {
      setDone(true);
      return;
    }

    if (result.status === "invalid") {
      const mapped = describeErrors(result.errors, labels.errors);
      if (mapped.token) {
        showAlert(mapped.token, true);
        return;
      }

      const passwordMessage = mapped.newPassword ?? mapped.password;
      if (passwordMessage) {
        setNewPasswordError(passwordMessage);
        newPasswordRef.current?.focus();
        return;
      }

      showAlert(labels.failed);
      return;
    }

    if (result.status === "tooManyRequests") {
      showAlert(labels.tooManyRequests);
      return;
    }

    showAlert(labels.failed);
  }

  if (linkState.kind === "reading") {
    return null;
  }

  if (!linkState.email || !linkState.token) {
    return (
      <div className="space-y-4">
        <div
          ref={missingLinkRef}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-5 shrink-0"
            aria-hidden="true"
          />
          <p>{labels.resetMissingLink}</p>
        </div>

        <Link
          href={`/${locale}/forgot-password`}
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "min-h-11 w-full px-6",
          )}
        >
          {labels.requestNewLink}
        </Link>
      </div>
    );
  }

  if (done) {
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
          <p>{labels.resetDone}</p>
        </div>

        <Link
          href={`/${locale}/sign-in`}
          className={cn(
            buttonVariants({ size: "lg" }),
            "min-h-11 w-full px-6 text-base font-semibold",
          )}
        >
          {labels.signInTab}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed break-words text-muted-foreground">
        {formatTemplate(labels.resetDescription, { email: linkState.email })}
      </p>

      {alert && (
        <div
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="space-y-2 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-start gap-3">
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <p>{alert.message}</p>
          </div>
          {alert.showRequestNewLink && (
            <div className="pl-8">
              <Link
                href={`/${locale}/forgot-password`}
                className="font-semibold text-primary-text underline underline-offset-4 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {labels.requestNewLink}
              </Link>
            </div>
          )}
        </div>
      )}

      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        className="space-y-4"
      >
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
          error={newPasswordError}
          onChange={(event) => {
            setNewPassword(event.target.value);
            if (newPasswordError) setNewPasswordError(null);
            if (alert) setAlert(null);
          }}
        />

        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="min-h-11 w-full cursor-pointer px-6 text-base font-semibold"
        >
          {submitting ? labels.resetting : labels.resetSubmit}
        </Button>
      </form>
    </div>
  );
}
