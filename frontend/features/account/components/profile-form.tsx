"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangleIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { updateProfile } from "@/lib/account/account-api";
import { getAccountHref, getSignInHref } from "@/lib/account/account-paths";
import { setSignedInCustomer } from "@/lib/account/customer-session";
import type { Customer } from "@/lib/account/types";
import type { Locale } from "@/lib/i18n/locales";

import {
  describeErrors,
  FULL_NAME_MAX_LENGTH,
  isAcceptedPhone,
  PHONE_MAX_LENGTH,
} from "../field-errors";
import type { AccountLabels } from "../types";

type ProfileFormProps = {
  locale: Locale;
  customer: Customer;
  labels: AccountLabels;
};

type ProfileField = "fullName" | "phone";

type FeedbackState =
  | { kind: "saved"; seq: number }
  | { kind: "error"; message: string; sessionExpired: boolean; seq: number };

export function ProfileForm({ locale, customer, labels }: ProfileFormProps) {
  const [fullName, setFullName] = useState(customer.fullName);
  const [phone, setPhone] = useState(customer.phone ?? "");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ProfileField, string>>
  >({});
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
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

  function clearFieldError(field: ProfileField) {
    if (fieldErrors[field]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
  }

  function focusFirstError(errors: Partial<Record<ProfileField, string>>) {
    if (errors.fullName) {
      fullNameRef.current?.focus();
    } else if (errors.phone) {
      phoneRef.current?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const trimmedName = fullName.trim();
    const validationErrors: Partial<Record<ProfileField, string>> = {};

    if (!trimmedName) {
      validationErrors.fullName = labels.errors.fullNameRequired;
    } else if (trimmedName.length > FULL_NAME_MAX_LENGTH) {
      validationErrors.fullName = labels.errors.fullNameTooLong;
    }

    if (!isAcceptedPhone(phone)) {
      validationErrors.phone = labels.errors.phoneInvalid;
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

    const result = await updateProfile({
      fullName: trimmedName,
      phone,
    });
    setSubmitting(false);

    if (result.status === "ok") {
      setSignedInCustomer(result.data);
      setFullName(result.data.fullName);
      setPhone(result.data.phone ?? "");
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
      const nextErrors: Partial<Record<ProfileField, string>> = {};
      if (mapped.fullName) nextErrors.fullName = mapped.fullName;
      if (mapped.phone) nextErrors.phone = mapped.phone;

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
      <div className="space-y-2">
        <p className="text-sm leading-none font-medium text-foreground">
          {labels.email}
        </p>
        <p className="flex min-h-11 items-center rounded-lg border border-input bg-muted px-2.5 py-2 text-base break-all text-muted-foreground sm:min-h-10 md:text-sm">
          {customer.email}
        </p>
        <p className="text-sm text-muted-foreground">
          {labels.emailReadOnlyHint}
        </p>
      </div>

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
          if (feedback) setFeedback(null);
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
          <p>{labels.profileSaved}</p>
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
        {submitting ? labels.savingProfile : labels.saveProfile}
      </Button>
    </form>
  );
}
