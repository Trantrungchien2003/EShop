"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { cn } from "cn";
import { AlertTriangleIcon, CircleCheckIcon } from "lucide-react";

import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import type { Locale } from "@/lib/i18n/locales";
import {
  clearLeadDraft,
  getLeadDraftMessageSnapshot,
  getLeadDraftServerSnapshot,
  getLeadDraftSessionIdSnapshot,
  subscribeLeadDraft,
} from "@/lib/leads/lead-draft";
import type { Region } from "@/lib/region/region";
import type { RequestIdState } from "@/lib/request-id";

import {
  buildLeadSubmitPayload,
  getLeadFieldOrder,
  mapServerLeadErrors,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_QUANTITY,
  MIN_QUANTITY,
  resolveLeadRequestId,
  submitLead,
  validateLeadForm,
  type LeadFieldErrorCodes,
  type LeadFieldErrors,
  type LeadFieldName,
  type LeadFormValues,
} from "../lead-request";
import type { CountryOption, LeadFormLabels, LeadSource } from "../types";

type LeadFormProps = {
  locale: Locale;
  region: Region;
  source: LeadSource;
  countries: readonly CountryOption[];
  productId?: number | null;
  fromChat?: boolean;
  labels: LeadFormLabels;
  className?: string;
};

function createInitialValues(hasProduct: boolean): LeadFormValues {
  return {
    name: "",
    phone: "",
    email: "",
    countryCode: "",
    quantity: hasProduct ? "1" : "",
    message: "",
    hasConsented: false,
    website: "",
  };
}

export function LeadForm({
  locale,
  region,
  source,
  countries,
  productId = null,
  fromChat = false,
  labels,
  className,
}: LeadFormProps) {
  const chatDraftMessage = useSyncExternalStore(
    subscribeLeadDraft,
    getLeadDraftMessageSnapshot,
    getLeadDraftServerSnapshot,
  );
  const chatSessionId = useSyncExternalStore(
    subscribeLeadDraft,
    getLeadDraftSessionIdSnapshot,
    getLeadDraftServerSnapshot,
  );
  const [appliedDraft, setAppliedDraft] = useState<string | null>(null);
  const [usingChatDraft, setUsingChatDraft] = useState(false);

  const effectiveSource: LeadSource = usingChatDraft ? "chat" : source;
  const isQuote = effectiveSource !== "consultationForm";
  const hasProduct = isQuote && productId !== null;
  const isInternational = region === "international";

  const consentId = useId();
  const consentErrorId = useId();
  const websiteId = useId();

  const [values, setValues] = useState<LeadFormValues>(() =>
    createInitialValues(hasProduct),
  );
  const [fieldErrors, setFieldErrors] = useState<LeadFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Pre-fill the message and mark source as "chat" when arriving via ?from=chat with a saved draft.
  if (fromChat && chatDraftMessage && appliedDraft !== chatDraftMessage) {
    const previousApplied = appliedDraft;
    setAppliedDraft(chatDraftMessage);
    setUsingChatDraft(true);
    setValues((previous) => ({
      ...previous,
      message:
        previous.message === "" || previous.message === previousApplied
          ? chatDraftMessage
          : previous.message,
    }));
  }

  const submittingRef = useRef(false);
  const requestIdStateRef = useRef<RequestIdState | null>(null);
  const shouldFocusNameRef = useRef(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const countryRef = useRef<HTMLSelectElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const generalErrorRef = useRef<HTMLDivElement>(null);
  const thanksHeadingRef = useRef<HTMLHeadingElement>(null);

  // Reset a sent or half-submitted form when restored from browser bfcache.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        submittingRef.current = false;
        requestIdStateRef.current = null;
        setSubmitting(false);
        setSubmitted(false);
        setAppliedDraft(null);
        setUsingChatDraft(false);
        setValues(createInitialValues(hasProduct));
        setFieldErrors({});
        setGeneralError(null);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [hasProduct]);

  useEffect(() => {
    if (submitted) {
      thanksHeadingRef.current?.focus();
    } else if (shouldFocusNameRef.current) {
      shouldFocusNameRef.current = false;
      nameRef.current?.focus();
    }
  }, [submitted]);

  function focusField(fieldName: LeadFieldName) {
    const map: Record<LeadFieldName, HTMLElement | null> = {
      name: nameRef.current,
      phone: phoneRef.current,
      email: emailRef.current,
      countryCode: countryRef.current,
      quantity: quantityRef.current,
      message: messageRef.current,
      hasConsented: consentRef.current,
    };
    map[fieldName]?.focus();
  }

  function focusFirstError(errors: LeadFieldErrors): boolean {
    for (const fieldName of getLeadFieldOrder(region)) {
      if (errors[fieldName]) {
        focusField(fieldName);
        return true;
      }
    }
    return false;
  }

  function toFieldErrors(codes: LeadFieldErrorCodes): LeadFieldErrors {
    const errors: LeadFieldErrors = {};
    for (const fieldName of getLeadFieldOrder(region)) {
      const code = codes[fieldName];
      if (code) errors[fieldName] = labels.errors[code];
    }
    return errors;
  }

  function updateField<K extends keyof LeadFormValues>(
    field: K,
    value: LeadFormValues[K],
  ) {
    setValues((previous) => ({ ...previous, [field]: value }));
    if (field !== "website") {
      const errorField = field as LeadFieldName;
      if (fieldErrors[errorField]) {
        setFieldErrors((previous) => {
          const next = { ...previous };
          delete next[errorField];
          return next;
        });
      }
    }
    if (generalError) {
      setGeneralError(null);
    }
  }

  function handleSendAnother() {
    requestIdStateRef.current = null;
    submittingRef.current = false;
    shouldFocusNameRef.current = true;
    setAppliedDraft(null);
    setUsingChatDraft(false);
    setValues(createInitialValues(hasProduct));
    setFieldErrors({});
    setGeneralError(null);
    setSubmitting(false);
    setSubmitted(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const nextErrors = toFieldErrors(
      validateLeadForm(values, {
        region,
        source: effectiveSource,
        hasProduct,
      }),
    );

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setGeneralError(labels.validationSummary);
      focusFirstError(nextErrors);
      return;
    }

    const payloadWithoutId = buildLeadSubmitPayload(values, {
      locale,
      region,
      source: effectiveSource,
      chatSessionId: usingChatDraft ? chatSessionId : null,
      productId: hasProduct ? productId : null,
    });
    const nextRequestIdState = resolveLeadRequestId(
      requestIdStateRef.current,
      payloadWithoutId,
    );
    requestIdStateRef.current = nextRequestIdState;

    submittingRef.current = true;
    setSubmitting(true);
    setFieldErrors({});
    setGeneralError(null);

    const result = await submitLead({
      ...payloadWithoutId,
      requestId: nextRequestIdState.requestId,
    });

    submittingRef.current = false;
    setSubmitting(false);

    if (result.status === "submitted") {
      requestIdStateRef.current = null;
      if (usingChatDraft) {
        clearLeadDraft();
      }
      setSubmitted(true);
      return;
    }

    if (result.status === "invalid") {
      const mapped = mapServerLeadErrors(result.errors, {
        region,
        hasEmail: values.email.trim().length > 0,
      });
      const serverErrors = toFieldErrors(mapped.fieldErrors);
      const hasFieldErrors = Object.keys(serverErrors).length > 0;
      setFieldErrors(serverErrors);
      setGeneralError(
        mapped.productUnavailable
          ? labels.productUnavailableError
          : hasFieldErrors
            ? labels.validationSummary
            : labels.rejectedError,
      );
      if (!focusFirstError(serverErrors)) {
        queueMicrotask(() => {
          generalErrorRef.current?.focus();
        });
      }
      return;
    }

    if (result.status === "tooManyRequests") {
      setGeneralError(labels.tooManyRequests);
      queueMicrotask(() => {
        generalErrorRef.current?.focus();
      });
      return;
    }

    setGeneralError(labels.networkError);
    queueMicrotask(() => {
      generalErrorRef.current?.focus();
    });
  }

  if (submitted) {
    return (
      <div className={cn("space-y-4 tile-3d p-6 sm:p-8", className)}>
        <div className="inline-flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CircleCheckIcon className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h2
            ref={thanksHeadingRef}
            tabIndex={-1}
            className="text-xl font-bold tracking-tight text-foreground focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring sm:text-2xl"
          >
            {isQuote
              ? labels.thanksHeadingQuote
              : labels.thanksHeadingConsultation}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {isQuote ? labels.thanksBodyQuote : labels.thanksBodyConsultation}
          </p>
        </div>
        <div className="pt-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleSendAnother}
            className="min-h-11 w-full cursor-pointer px-6 text-sm font-semibold sm:w-auto sm:text-base"
          >
            {labels.sendAnother}
          </Button>
        </div>
      </div>
    );
  }

  const phoneField = (
    <TextField
      ref={phoneRef}
      label={isInternational ? labels.phoneOptional : labels.phone}
      hint={isInternational ? labels.internationalPhoneHint : undefined}
      name="phone"
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      required={!isInternational}
      maxLength={30}
      disabled={submitting}
      placeholder={
        isInternational
          ? labels.internationalPhonePlaceholder
          : labels.phonePlaceholder
      }
      value={values.phone}
      error={fieldErrors.phone}
      className="h-11 text-base sm:h-10 md:text-sm"
      onChange={(event) => updateField("phone", event.target.value)}
    />
  );

  const emailField = (
    <TextField
      ref={emailRef}
      label={isInternational ? labels.email : labels.emailOptional}
      name="email"
      type="email"
      autoComplete="email"
      required={isInternational}
      maxLength={254}
      disabled={submitting}
      placeholder={labels.emailPlaceholder}
      value={values.email}
      error={fieldErrors.email}
      className="h-11 text-base sm:h-10 md:text-sm"
      onChange={(event) => updateField("email", event.target.value)}
    />
  );

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className={cn("space-y-4 tile-3d p-5 sm:p-6", className)}
    >
      {/* Off-screen trap field: never visible or reachable by people or assistive technology. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-[9999px] left-0 h-px w-px overflow-hidden opacity-0"
      >
        <label htmlFor={websiteId}>Website</label>
        <input
          id={websiteId}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={values.website}
          onChange={(event) => updateField("website", event.target.value)}
        />
      </div>

      {isQuote ? (
        <>
          <TextField
            ref={nameRef}
            label={labels.name}
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={MAX_NAME_LENGTH}
            disabled={submitting}
            placeholder={labels.namePlaceholder}
            value={values.name}
            error={fieldErrors.name}
            className="h-11 text-base sm:h-10 md:text-sm"
            onChange={(event) => updateField("name", event.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            {isInternational ? (
              <>
                <div className="min-w-0">{emailField}</div>
                <div className="min-w-0">{phoneField}</div>
              </>
            ) : (
              <>
                <div className="min-w-0">{phoneField}</div>
                <div className="min-w-0">{emailField}</div>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <TextField
              ref={nameRef}
              label={labels.name}
              name="name"
              type="text"
              autoComplete="name"
              required
              maxLength={MAX_NAME_LENGTH}
              disabled={submitting}
              placeholder={labels.namePlaceholder}
              value={values.name}
              error={fieldErrors.name}
              className="h-11 text-base sm:h-10 md:text-sm"
              onChange={(event) => updateField("name", event.target.value)}
            />
          </div>
          <div className="min-w-0">
            {isInternational ? emailField : phoneField}
          </div>
        </div>
      )}

      {isInternational && (
        <SelectField
          ref={countryRef}
          label={labels.country}
          name="countryCode"
          autoComplete="country"
          required
          disabled={submitting}
          value={values.countryCode}
          error={fieldErrors.countryCode}
          className="[&_select]:h-11 [&_select]:text-base sm:[&_select]:h-10 md:[&_select]:text-sm"
          onChange={(event) => updateField("countryCode", event.target.value)}
        >
          <NativeSelectOption value="">
            {labels.countryPlaceholder}
          </NativeSelectOption>
          {countries.map((country) => (
            <NativeSelectOption key={country.code} value={country.code}>
              {country.name}
            </NativeSelectOption>
          ))}
        </SelectField>
      )}

      {hasProduct && (
        <div className="sm:max-w-48">
          <TextField
            ref={quantityRef}
            label={labels.quantity}
            name="quantity"
            type="number"
            inputMode="numeric"
            min={MIN_QUANTITY}
            max={MAX_QUANTITY}
            step={1}
            required
            disabled={submitting}
            value={values.quantity}
            error={fieldErrors.quantity}
            className="h-11 text-base sm:h-10 md:text-sm"
            onChange={(event) => updateField("quantity", event.target.value)}
          />
        </div>
      )}

      <TextareaField
        ref={messageRef}
        label={isQuote ? labels.messageQuote : labels.messageConsultation}
        name="message"
        rows={isQuote ? 4 : 3}
        maxLength={MAX_MESSAGE_LENGTH}
        disabled={submitting}
        placeholder={
          isQuote
            ? labels.messageQuotePlaceholder
            : labels.messageConsultationPlaceholder
        }
        value={values.message}
        error={fieldErrors.message}
        className="text-base md:text-sm"
        onChange={(event) => updateField("message", event.target.value)}
      />

      <div className="space-y-2 pt-1">
        <label
          htmlFor={consentId}
          className="flex min-h-11 cursor-pointer items-start gap-3 text-sm leading-relaxed text-foreground"
        >
          <input
            ref={consentRef}
            id={consentId}
            type="checkbox"
            name="hasConsented"
            checked={values.hasConsented}
            disabled={submitting}
            aria-invalid={fieldErrors.hasConsented ? true : undefined}
            aria-describedby={
              fieldErrors.hasConsented ? consentErrorId : undefined
            }
            onChange={(event) =>
              updateField("hasConsented", event.target.checked)
            }
            className="mt-1 size-5 shrink-0 rounded border border-input accent-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:size-4"
          />
          <span>{labels.consentLabel}</span>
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

      {generalError && (
        <div
          ref={generalErrorRef}
          tabIndex={-1}
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AlertTriangleIcon
            className="mt-0.5 size-5 shrink-0"
            aria-hidden="true"
          />
          <p>{generalError}</p>
        </div>
      )}

      <div className="pt-1">
        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="min-h-11 w-full cursor-pointer px-6 text-base font-semibold sm:w-auto"
        >
          {submitting
            ? labels.submitting
            : isQuote
              ? labels.submitQuote
              : labels.submitConsultation}
        </Button>
      </div>
    </form>
  );
}
