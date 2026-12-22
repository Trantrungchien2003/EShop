"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { register } from "@/lib/account/account-api";
import { getSafeReturnUrl, getSignInHref } from "@/lib/account/account-paths";
import { loadFullPage } from "@/lib/account/load-full-page";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import { isValidEmail, MAX_EMAIL_LENGTH } from "@/lib/contact-validation";
import type { Locale } from "@/lib/i18n/locales";

import {
  describeErrors,
  FULL_NAME_MAX_LENGTH,
  isAcceptedPhone,
  MIN_PASSWORD_LENGTH,
  PASSWORD_MAX_LENGTH,
  PHONE_MAX_LENGTH,
} from "../field-errors";
import type { AccountLabels } from "../types";
import { PasswordField } from "./password-field";

type RegisterFormProps = {
  locale: Locale;
  labels: AccountLabels;
};

type RegisterField =
  "fullName" | "email" | "phone" | "password" | "hasConsented";

const FIELD_ORDER: readonly RegisterField[] = [
  "fullName",
  "email",
  "phone",
  "password",
  "hasConsented",
];

type AlertState = {
  message: string;
  seq: number;
};

export function RegisterForm({ locale, labels }: RegisterFormProps) {
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("returnUrl");
  const session = useCustomerSession();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [hasConsented, setHasConsented] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<RegisterField, string>>
  >({});
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const consentId = useId();
  const consentErrorId = `${consentId}-error`;
  const rememberMeId = useId();

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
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

  function clearFieldError(field: RegisterField) {
    if (fieldErrors[field]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
  }

  function focusFirstError(errors: Partial<Record<RegisterField, string>>) {
    const refs: Record<RegisterField, HTMLInputElement | null> = {
      fullName: fullNameRef.current,
      email: emailRef.current,
      phone: phoneRef.current,
      password: passwordRef.current,
      hasConsented: consentRef.current,
    };

    for (const field of FIELD_ORDER) {
      if (errors[field]) {
        refs[field]?.focus();
        return;
      }
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const validationErrors: Partial<Record<RegisterField, string>> = {};

    if (!trimmedName) {
      validationErrors.fullName = labels.errors.fullNameRequired;
    } else if (trimmedName.length > FULL_NAME_MAX_LENGTH) {
      validationErrors.fullName = labels.errors.fullNameTooLong;
    }

    if (!trimmedEmail) {
      validationErrors.email = labels.errors.emailRequired;
    } else if (!isValidEmail(trimmedEmail)) {
      validationErrors.email = labels.errors.emailInvalid;
    }

    if (!isAcceptedPhone(phone)) {
      validationErrors.phone = labels.errors.phoneInvalid;
    }

    if (password.length === 0) {
      validationErrors.password = labels.errors.passwordRequired;
    } else if (password.length < MIN_PASSWORD_LENGTH) {
      validationErrors.password = labels.errors.passwordTooShort;
    }

    if (!hasConsented) {
      validationErrors.hasConsented = labels.errors.consentRequired;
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

    const result = await register({
      fullName: trimmedName,
      email: trimmedEmail,
      phone,
      password,
      hasConsented,
      rememberMe,
    });

    if (result.status === "ok") {
      loadFullPage(getSafeReturnUrl(returnUrl, locale));
      return;
    }

    setSubmitting(false);

    if (result.status === "duplicate" && result.fields.includes("email")) {
      const duplicateErrors = { email: labels.errors.emailTaken };
      setFieldErrors(duplicateErrors);
      focusFirstError(duplicateErrors);
      return;
    }

    if (result.status === "invalid") {
      const mapped = describeErrors(result.errors, labels.errors);
      const nextErrors: Partial<Record<RegisterField, string>> = {};
      for (const field of FIELD_ORDER) {
        if (mapped[field]) {
          nextErrors[field] = mapped[field];
        }
      }

      if (Object.keys(nextErrors).length > 0) {
        setFieldErrors(nextErrors);
        focusFirstError(nextErrors);
        return;
      }
    }

    if (result.status === "tooManyRequests") {
      showAlert(labels.tooManyRequests);
      return;
    }

    showAlert(labels.failed);
  }

  const [consentBefore, consentAfter = ""] = labels.consent.split("{policy}");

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
          ref={fullNameRef}
          label={labels.fullName}
          name="fullName"
          type="text"
          autoComplete="name"
          maxLength={FULL_NAME_MAX_LENGTH}
          required
          disabled={submitting}
          placeholder={labels.fullNamePlaceholder}
          value={fullName}
          error={fieldErrors.fullName}
          className="h-11 text-base sm:h-10 md:text-sm"
          onChange={(event) => {
            setFullName(event.target.value);
            clearFieldError("fullName");
            if (alert) setAlert(null);
          }}
        />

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

        <TextField
          ref={phoneRef}
          label={labels.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={PHONE_MAX_LENGTH}
          disabled={submitting}
          placeholder={labels.phonePlaceholder}
          value={phone}
          error={fieldErrors.phone}
          className="h-11 text-base sm:h-10 md:text-sm"
          onChange={(event) => {
            setPhone(event.target.value);
            clearFieldError("phone");
            if (alert) setAlert(null);
          }}
        />

        <PasswordField
          ref={passwordRef}
          label={labels.password}
          name="password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX_LENGTH}
          required
          disabled={submitting}
          hint={labels.passwordHint}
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

        <div className="space-y-1.5">
          <label
            htmlFor={consentId}
            className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground"
          >
            <input
              ref={consentRef}
              id={consentId}
              type="checkbox"
              name="hasConsented"
              checked={hasConsented}
              disabled={submitting}
              aria-invalid={fieldErrors.hasConsented ? true : undefined}
              aria-describedby={
                fieldErrors.hasConsented ? consentErrorId : undefined
              }
              onChange={(event) => {
                setHasConsented(event.target.checked);
                clearFieldError("hasConsented");
                if (alert) setAlert(null);
              }}
              className="mt-1 size-5 shrink-0 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-4"
            />
            <span>
              {consentBefore}
              <Link
                href={`/${locale}/policies/privacy`}
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {labels.privacyPolicy}
              </Link>
              {consentAfter}
            </span>
          </label>
          {fieldErrors.hasConsented && (
            <p
              id={consentErrorId}
              role="alert"
              className="text-sm text-destructive"
            >
              {fieldErrors.hasConsented}
            </p>
          )}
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
          {submitting ? labels.registering : labels.registerSubmit}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {labels.haveAccount}{" "}
        <Link
          href={getSignInHref(locale, "sign-in", returnUrl)}
          className="font-semibold text-primary underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {labels.signInTab}
        </Link>
      </p>
    </div>
  );
}
