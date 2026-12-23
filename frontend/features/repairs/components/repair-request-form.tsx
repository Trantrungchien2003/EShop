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
import {
  AlertTriangleIcon,
  CircleCheckIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
} from "lucide-react";
import Link from "next/link";

import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { MAX_EMAIL_LENGTH } from "@/lib/contact-validation";
import type { Locale } from "@/lib/i18n/locales";
import {
  clearRepairDraft,
  getRepairDraftProblemSnapshot,
  getRepairDraftServerSnapshot,
  getRepairDraftSessionIdSnapshot,
  subscribeRepairDraft,
} from "@/lib/repairs/repair-draft";
import type { RequestIdState } from "@/lib/request-id";
import { MAX_SERIAL_LENGTH } from "@/lib/serial-numbers";
import type {
  FloatingContactKind,
  FloatingContactLink,
} from "@/lib/store/contact-links";

import {
  buildRepairSubmitPayload,
  mapServerRepairErrors,
  MAX_CUSTOMER_NAME_LENGTH,
  MAX_PROBLEM_LENGTH,
  MAX_PRODUCT_TEXT_LENGTH,
  REPAIR_FIELD_ORDER,
  resolveRepairRequestId,
  submitRepair,
  validateRepairForm,
  type RepairFieldErrorCodes,
  type RepairFieldErrors,
  type RepairFieldName,
  type RepairFormValues,
} from "../repair-request";
import type { RepairRequestLabels } from "../types";

type RepairRequestFormProps = {
  locale: Locale;
  fromChat?: boolean;
  contactLinks: readonly FloatingContactLink[];
  labels: RepairRequestLabels;
};

function createInitialValues(): RepairFormValues {
  return {
    serialNumber: "",
    productText: "",
    problem: "",
    customerName: "",
    phone: "",
    email: "",
    hasConsented: false,
    website: "",
  };
}

function renderContactIcon(kind: FloatingContactKind) {
  switch (kind) {
    case "zalo":
    case "whatsApp":
      return (
        <MessageCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
      );
    case "call":
      return <PhoneIcon className="size-3.5 shrink-0" aria-hidden="true" />;
    case "email":
      return <MailIcon className="size-3.5 shrink-0" aria-hidden="true" />;
  }
}

function getContactLabel(
  kind: FloatingContactKind,
  labels: RepairRequestLabels,
): string {
  switch (kind) {
    case "zalo":
      return labels.contactZalo;
    case "call":
      return labels.contactCall;
    case "whatsApp":
      return labels.contactWhatsApp;
    case "email":
      return labels.contactEmail;
  }
}

export function RepairRequestForm({
  locale,
  fromChat = false,
  contactLinks,
  labels,
}: RepairRequestFormProps) {
  const chatDraftProblem = useSyncExternalStore(
    subscribeRepairDraft,
    getRepairDraftProblemSnapshot,
    getRepairDraftServerSnapshot,
  );
  const chatSessionId = useSyncExternalStore(
    subscribeRepairDraft,
    getRepairDraftSessionIdSnapshot,
    getRepairDraftServerSnapshot,
  );
  const [appliedDraft, setAppliedDraft] = useState<string | null>(null);
  const [usingChatDraft, setUsingChatDraft] = useState(false);

  const consentId = useId();
  const consentErrorId = useId();
  const websiteId = useId();

  const [values, setValues] = useState<RepairFormValues>(createInitialValues);
  const [fieldErrors, setFieldErrors] = useState<RepairFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [showContactFallback, setShowContactFallback] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  // Pre-fill problem description when arriving from AI chat handoff (?from=chat) with a saved draft.
  if (fromChat && chatDraftProblem && appliedDraft !== chatDraftProblem) {
    const previousApplied = appliedDraft;
    setAppliedDraft(chatDraftProblem);
    setUsingChatDraft(true);
    setValues((previous) => ({
      ...previous,
      problem:
        previous.problem === "" || previous.problem === previousApplied
          ? chatDraftProblem
          : previous.problem,
    }));
  }

  const submittingRef = useRef(false);
  const requestIdStateRef = useRef<RequestIdState | null>(null);
  const shouldFocusSerialRef = useRef(false);

  const serialRef = useRef<HTMLInputElement>(null);
  const productTextRef = useRef<HTMLInputElement>(null);
  const problemRef = useRef<HTMLTextAreaElement>(null);
  const customerNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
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
        setSubmittedCode(null);
        setAppliedDraft(null);
        setUsingChatDraft(false);
        setValues(createInitialValues());
        setFieldErrors({});
        setGeneralError(null);
        setShowContactFallback(false);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  useEffect(() => {
    if (submitted) {
      thanksHeadingRef.current?.focus();
    } else if (shouldFocusSerialRef.current) {
      shouldFocusSerialRef.current = false;
      serialRef.current?.focus();
    }
  }, [submitted]);

  function focusField(fieldName: RepairFieldName) {
    const map: Record<RepairFieldName, HTMLElement | null> = {
      serialNumber: serialRef.current,
      productText: productTextRef.current,
      problem: problemRef.current,
      customerName: customerNameRef.current,
      phone: phoneRef.current,
      email: emailRef.current,
      hasConsented: consentRef.current,
    };
    map[fieldName]?.focus();
  }

  function focusFirstError(errors: RepairFieldErrors): boolean {
    for (const fieldName of REPAIR_FIELD_ORDER) {
      if (errors[fieldName]) {
        focusField(fieldName);
        return true;
      }
    }
    return false;
  }

  function toFieldErrors(codes: RepairFieldErrorCodes): RepairFieldErrors {
    const errors: RepairFieldErrors = {};
    for (const fieldName of REPAIR_FIELD_ORDER) {
      const code = codes[fieldName];
      if (code) errors[fieldName] = labels.errors[code];
    }
    return errors;
  }

  function updateField<K extends keyof RepairFormValues>(
    field: K,
    value: RepairFormValues[K],
  ) {
    setValues((previous) => ({ ...previous, [field]: value }));
    if (field !== "website") {
      const errorField = field as RepairFieldName;
      if (
        fieldErrors[errorField] ||
        (field === "productText" && fieldErrors.serialNumber)
      ) {
        setFieldErrors((previous) => {
          const next = { ...previous };
          delete next[errorField];
          if (field === "productText" && !values.serialNumber.trim()) {
            delete next.serialNumber;
          }
          return next;
        });
      }
    }
    if (generalError) {
      setGeneralError(null);
      setShowContactFallback(false);
    }
  }

  function handleSendAnother() {
    requestIdStateRef.current = null;
    submittingRef.current = false;
    shouldFocusSerialRef.current = true;
    setAppliedDraft(null);
    setUsingChatDraft(false);
    setValues(createInitialValues());
    setFieldErrors({});
    setGeneralError(null);
    setShowContactFallback(false);
    setSubmitting(false);
    setSubmittedCode(null);
    setSubmitted(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const nextErrors = toFieldErrors(validateRepairForm(values));
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setGeneralError(labels.validationSummary);
      setShowContactFallback(false);
      focusFirstError(nextErrors);
      return;
    }

    const payloadWithoutId = buildRepairSubmitPayload(values, {
      locale,
      chatSessionId: usingChatDraft ? chatSessionId : null,
    });
    const nextRequestIdState = resolveRepairRequestId(
      requestIdStateRef.current,
      payloadWithoutId,
    );
    requestIdStateRef.current = nextRequestIdState;

    submittingRef.current = true;
    setSubmitting(true);
    setFieldErrors({});
    setGeneralError(null);
    setShowContactFallback(false);

    const result = await submitRepair({
      ...payloadWithoutId,
      requestId: nextRequestIdState.requestId,
    });

    submittingRef.current = false;
    setSubmitting(false);

    if (result.status === "submitted") {
      requestIdStateRef.current = null;
      if (usingChatDraft) {
        clearRepairDraft();
      }
      setSubmittedCode(result.code);
      setSubmitted(true);
      return;
    }

    if (result.status === "invalid") {
      const serverCodes = mapServerRepairErrors(result.errors, {
        hasSerial: values.serialNumber.trim().length > 0,
      });
      const serverErrors = toFieldErrors(serverCodes);
      const hasFieldErrors = Object.keys(serverErrors).length > 0;
      setFieldErrors(serverErrors);
      setGeneralError(
        hasFieldErrors ? labels.validationSummary : labels.rejectedError,
      );
      setShowContactFallback(!hasFieldErrors);
      if (!focusFirstError(serverErrors)) {
        queueMicrotask(() => {
          generalErrorRef.current?.focus();
        });
      }
      return;
    }

    if (result.status === "tooManyRequests") {
      setGeneralError(labels.tooManyRequests);
      setShowContactFallback(true);
      queueMicrotask(() => {
        generalErrorRef.current?.focus();
      });
      return;
    }

    setGeneralError(labels.networkError);
    setShowContactFallback(true);
    queueMicrotask(() => {
      generalErrorRef.current?.focus();
    });
  }

  const consentParts = labels.consentText.split("{policy}");

  if (submitted) {
    return (
      <div className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-8">
        <div className="inline-flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
          <CircleCheckIcon className="size-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h2
            ref={thanksHeadingRef}
            tabIndex={-1}
            className="text-xl font-extrabold tracking-tight text-foreground focus:outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring sm:text-2xl"
          >
            {labels.thanksHeading}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {labels.thanksBody}
          </p>
        </div>

        {submittedCode && (
          <div className="space-y-1.5 border-y border-border py-4">
            <p className="text-xs font-semibold text-muted-foreground uppercase">
              {labels.ticketCodeLabel}
            </p>
            <p className="font-mono text-2xl font-extrabold tracking-wide break-all text-primary sm:text-3xl">
              {submittedCode}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {labels.keepCodeHint}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href={`/${locale}/repair-tracking`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "min-h-11 w-full px-6 text-sm font-semibold sm:min-h-10 sm:w-auto sm:text-base",
            )}
          >
            {labels.trackRepair}
          </Link>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={handleSendAnother}
            className="min-h-11 w-full cursor-pointer px-6 text-sm font-semibold sm:min-h-10 sm:w-auto sm:text-base"
          >
            {labels.sendAnother}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      method="post"
      noValidate
      onSubmit={handleSubmit}
      className="space-y-6 rounded-xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:p-6"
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

      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <span
            className="h-4 w-1 shrink-0 rounded-full bg-primary"
            aria-hidden="true"
          />
          <span>{labels.deviceSection}</span>
        </h2>

        <TextField
          ref={serialRef}
          label={labels.serialLabel}
          hint={labels.serialHint}
          name="serialNumber"
          type="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={MAX_SERIAL_LENGTH}
          disabled={submitting}
          placeholder={labels.serialPlaceholder}
          value={values.serialNumber}
          error={fieldErrors.serialNumber}
          className="h-11 font-mono text-base sm:h-10 md:text-sm"
          onChange={(event) => updateField("serialNumber", event.target.value)}
        />

        <TextField
          ref={productTextRef}
          label={labels.productTextLabel}
          name="productText"
          type="text"
          maxLength={MAX_PRODUCT_TEXT_LENGTH}
          disabled={submitting}
          placeholder={labels.productTextPlaceholder}
          value={values.productText}
          error={fieldErrors.productText}
          className="h-11 text-base sm:h-10 md:text-sm"
          onChange={(event) => updateField("productText", event.target.value)}
        />

        <TextareaField
          ref={problemRef}
          label={labels.problemLabel}
          name="problem"
          rows={4}
          required
          maxLength={MAX_PROBLEM_LENGTH}
          disabled={submitting}
          placeholder={labels.problemPlaceholder}
          value={values.problem}
          error={fieldErrors.problem}
          className="text-base md:text-sm"
          onChange={(event) => updateField("problem", event.target.value)}
        />
      </section>

      <section className="space-y-4 border-t border-border pt-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
          <span
            className="h-4 w-1 shrink-0 rounded-full bg-primary"
            aria-hidden="true"
          />
          <span>{labels.contactSection}</span>
        </h2>

        <TextField
          ref={customerNameRef}
          label={labels.customerNameLabel}
          name="customerName"
          type="text"
          autoComplete="name"
          required
          maxLength={MAX_CUSTOMER_NAME_LENGTH}
          disabled={submitting}
          placeholder={labels.customerNamePlaceholder}
          value={values.customerName}
          error={fieldErrors.customerName}
          className="h-11 text-base sm:h-10 md:text-sm"
          onChange={(event) => updateField("customerName", event.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <TextField
              ref={phoneRef}
              label={labels.phoneLabel}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              maxLength={30}
              disabled={submitting}
              placeholder={labels.phonePlaceholder}
              value={values.phone}
              error={fieldErrors.phone}
              className="h-11 text-base sm:h-10 md:text-sm"
              onChange={(event) => updateField("phone", event.target.value)}
            />
          </div>

          <div className="min-w-0">
            <TextField
              ref={emailRef}
              label={labels.emailLabel}
              name="email"
              type="email"
              autoComplete="email"
              maxLength={MAX_EMAIL_LENGTH}
              disabled={submitting}
              placeholder={labels.emailPlaceholder}
              value={values.email}
              error={fieldErrors.email}
              className="h-11 text-base sm:h-10 md:text-sm"
              onChange={(event) => updateField("email", event.target.value)}
            />
          </div>
        </div>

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
            <span className="min-w-0">
              {consentParts[0]}
              <Link
                href={`/${locale}/policies/privacy`}
                className="font-semibold text-primary underline underline-offset-4 hover:text-(--primary-hover) focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {labels.privacyPolicy}
              </Link>
              {consentParts[1] ?? ""}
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
      </section>

      {generalError && (
        <div
          ref={generalErrorRef}
          tabIndex={-1}
          role="alert"
          className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex items-start gap-3 font-medium">
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0"
              aria-hidden="true"
            />
            <p className="min-w-0">{generalError}</p>
          </div>

          {showContactFallback && (
            <div className="space-y-2 border-t border-destructive/20 pt-3 text-foreground">
              <p className="text-xs font-semibold text-muted-foreground">
                {labels.contactAlternative}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {contactLinks.map((link) => (
                  <a
                    key={link.kind}
                    href={link.href}
                    target={link.external ? "_blank" : undefined}
                    rel={link.external ? "noopener noreferrer" : undefined}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-foreground transition-colors hover:bg-[#fff5f5] hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
                  >
                    {renderContactIcon(link.kind)}
                    <span>{getContactLabel(link.kind, labels)}</span>
                  </a>
                ))}
                <Link
                  href={`/${locale}/contact`}
                  className="inline-flex min-h-11 items-center rounded-lg border border-border bg-white px-3 text-xs font-semibold text-primary transition-colors hover:bg-[#fff5f5] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
                >
                  {labels.contactPageLink}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="pt-1">
        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="min-h-11 w-full cursor-pointer px-6 text-base font-semibold sm:min-h-10 sm:w-auto"
        >
          {submitting ? labels.submitting : labels.submit}
        </Button>
      </div>
    </form>
  );
}
