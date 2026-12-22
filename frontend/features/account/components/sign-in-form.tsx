"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/account/account-api";
import { getSafeReturnUrl, getSignInHref } from "@/lib/account/account-paths";
import { loadFullPage } from "@/lib/account/load-full-page";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import { isValidEmail, MAX_EMAIL_LENGTH } from "@/lib/contact-validation";
import type { Locale } from "@/lib/i18n/locales";

import { describeErrors, PASSWORD_MAX_LENGTH } from "../field-errors";
import type { AccountLabels } from "../types";
import { PasswordField } from "./password-field";

type SignInFormProps = {
  locale: Locale;
  labels: AccountLabels;
};

type SignInField = "email" | "password";

type AlertState = {
  message: string;
  seq: number;
};

export function SignInForm({ locale, labels }: SignInFormProps) {
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("returnUrl");
  const session = useCustomerSession();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<SignInField, string>>
  >({});
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const rememberMeId = useId();
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (session.status === "signedIn") {
      loadFullPage(getSafeReturnUrl(returnUrl, locale), { replace: true });
    }
  }, [session.status, returnUrl, locale]);

  useEffect(() => {
    if (alert) {
      alertRef.current?.focus();
    }
  }, [alert]);

  function showAlert(message: string) {
    seqRef.current += 1;
    setAlert({ message, seq: seqRef.current });
  }

  function clearFieldError(field: SignInField) {
    if (fieldErrors[field]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
  }

  function focusFirstError(errors: Partial<Record<SignInField, string>>) {
    if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    const validationErrors: Partial<Record<SignInField, string>> = {};

    if (!trimmedEmail) {
      validationErrors.email = labels.errors.emailRequired;
    } else if (!isValidEmail(trimmedEmail)) {
      validationErrors.email = labels.errors.emailInvalid;
    }

    if (password.length === 0) {
      validationErrors.password = labels.errors.passwordRequired;
    }

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      setAlert(null);
      focusFirstError(validationErrors);
      return;
    }

    setSubmitting(true);
    setFieldErrors({});
    setAlert(null);

    const result = await signIn({
      email: trimmedEmail,
      password,
      rememberMe,
    });

    if (result.status === "ok") {
      loadFullPage(getSafeReturnUrl(returnUrl, locale));
      return;
    }

    setSubmitting(false);

    if (result.status === "unauthorized") {
      showAlert(labels.wrongCredentials);
      return;
    }

    if (result.status === "tooManyRequests") {
      showAlert(labels.tooManyRequests);
      return;
    }

    if (result.status === "invalid") {
      const mapped = describeErrors(result.errors, labels.errors);
      const nextErrors: Partial<Record<SignInField, string>> = {};
      if (mapped.email) nextErrors.email = mapped.email;
      if (mapped.password) nextErrors.password = mapped.password;

      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        focusFirstError(nextErrors);
        return;
      }
    }

    showAlert(labels.failed);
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
          error={fieldErrors.email}
          className="h-11 text-base sm:h-10 md:text-sm"
          onChange={(event) => {
            setEmail(event.target.value);
            clearFieldError("email");
            if (alert) setAlert(null);
          }}
        />

        <div className="space-y-1.5">
          <PasswordField
            ref={passwordRef}
            label={labels.password}
            name="password"
            autoComplete="current-password"
            maxLength={PASSWORD_MAX_LENGTH}
            required
            disabled={submitting}
            showLabel={labels.showPassword}
            hideLabel={labels.hidePassword}
            value={password}
            error={fieldErrors.password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearFieldError("password");
              if (alert) setAlert(null);
            }}
          />

          <div className="flex justify-end">
            <Link
              href={`/${locale}/forgot-password`}
              className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.forgotPasswordLink}
            </Link>
          </div>
        </div>

        <label
          htmlFor={rememberMeId}
          className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground"
        >
          <input
            id={rememberMeId}
            type="checkbox"
            name="rememberMe"
            checked={rememberMe}
            disabled={submitting}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="mt-1 size-5 shrink-0 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-4"
          />
          <span>{labels.rememberMe}</span>
        </label>

        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="min-h-11 w-full cursor-pointer px-6 text-base font-semibold"
        >
          {submitting ? labels.signingIn : labels.signInSubmit}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {labels.noAccount}{" "}
        <Link
          href={getSignInHref(locale, "register", returnUrl)}
          className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {labels.createAccount}
        </Link>
      </p>
    </div>
  );
}
