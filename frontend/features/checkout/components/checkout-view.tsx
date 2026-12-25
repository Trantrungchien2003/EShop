"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { cn } from "cn";
import {
  AlertTriangleIcon,
  BanknoteIcon,
  CreditCardIcon,
  QrCodeIcon,
  ShoppingBagIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { EmailConfirmationNotice } from "@/components/email-confirmation-notice";
import { SelectField } from "@/components/select-field";
import { TextField } from "@/components/text-field";
import { TextareaField } from "@/components/textarea-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { getSignInHref } from "@/lib/account/account-paths";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import { isValidVietnamPhone } from "@/lib/contact-validation";
import {
  readCart,
  removeCartItems,
  type CartItem,
} from "@/lib/cart/cart-storage";
import {
  fetchCartSummary,
  prefetchCartSummary,
  type CartSummary,
  type DiscountCodeError,
} from "@/lib/cart/cart-summary";
import {
  clearDiscountCode,
  normalizeDiscountCode,
  readDiscountCode,
  writeDiscountCode,
} from "@/lib/cart/discount-code-storage";
import { useCart } from "@/lib/cart/use-cart";
import { formatPrice, type Currency } from "@/lib/format-price";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { saveLastOrder } from "@/lib/orders/last-order-storage";
import type { PaymentMethod } from "@/lib/orders/types";
import { fetchVnPayStatus } from "@/lib/payments/vnpay-api";

import {
  buildOrderSubmitPayload,
  CHECKOUT_FIELD_ORDER,
  isAllowedPaymentMethod,
  mapServerCheckoutErrors,
  placeOrder,
  resolveRequestId,
  validateCheckoutForm,
  type CheckoutFieldErrorCodes,
  type CheckoutFieldErrors,
  type CheckoutFieldName,
  type CheckoutFormValues,
  type RequestIdState,
} from "../checkout-request";
import { getDiscountCodeErrorMessage } from "../discount-code-error";
import type { CheckoutLabels } from "../types";
import { VIETNAM_PROVINCES } from "../vietnam-provinces";
import { CheckoutAccountHint } from "./checkout-account-hint";
import { CheckoutPageSkeleton } from "./checkout-skeleton";
import { CheckoutSummary } from "./checkout-summary";

type CheckoutViewProps = {
  locale: Locale;
  acceptsBankTransfer: boolean;
  labels: CheckoutLabels;
};

type FetchState = {
  summary: CartSummary | null;
  summaryKey: string | null;
  errorKey: string | null;
};

type PriceChangeNotice = {
  oldTotal: number;
  newTotal: number;
};

type SubmitAuthError = "signInRequired" | "emailNotConfirmed" | null;

function serializeCartItems(items: readonly CartItem[]): string {
  return items.map((item) => `${item.productId}:${item.quantity}`).join(",");
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

const INITIAL_FORM_VALUES: CheckoutFormValues = {
  customerName: "",
  phone: "",
  email: "",
  province: "",
  address: "",
  note: "",
  paymentMethod: "cashOnDelivery",
  hasConsented: false,
};

export function CheckoutView({
  locale,
  acceptsBankTransfer,
  labels,
}: CheckoutViewProps) {
  // Start POST /api/cart/summary on the first browser render without changing the hydrated skeleton.
  const [initialDiscountCode] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      const storedItems = readCart();
      const storedCode = readDiscountCode();
      if (storedItems.length > 0) {
        prefetchCartSummary({
          language: locale,
          currency: "VND",
          items: storedItems,
          discountCode: storedCode,
        });
      }
      return storedCode;
    }
    return null;
  });

  const router = useRouter();
  const { items, isLoaded } = useCart();

  const paymentLegendId = useId();
  const paymentErrorId = useId();
  const consentId = useId();
  const consentErrorId = useId();

  const [values, setValues] = useState<CheckoutFormValues>(INITIAL_FORM_VALUES);
  const [acceptsVnPay, setAcceptsVnPay] = useState(false);
  const session = useCustomerSession();
  const [hasPrefilled, setHasPrefilled] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [submitAuthError, setSubmitAuthError] = useState<SubmitAuthError>(null);
  const [priceChange, setPriceChange] = useState<PriceChangeNotice | null>(
    null,
  );
  const [activeDiscountCode, setActiveDiscountCode] = useState<string | null>(
    initialDiscountCode,
  );
  const [discountCodeInput, setDiscountCodeInput] = useState(
    initialDiscountCode ?? "",
  );
  const [discountInputError, setDiscountInputError] = useState<string | null>(
    null,
  );
  const [submitDiscountError, setSubmitDiscountError] =
    useState<DiscountCodeError | null>(null);
  const [unavailableAfterSubmit, setUnavailableAfterSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [fetchState, setFetchState] = useState<FetchState>({
    summary: null,
    summaryKey: null,
    errorKey: null,
  });

  const fetchIdRef = useRef(0);
  const submittingRef = useRef(false);
  const requestIdStateRef = useRef<RequestIdState | null>(null);
  const priceAlertRef = useRef<HTMLDivElement>(null);
  const discountAlertRef = useRef<HTMLDivElement>(null);
  const authAlertRef = useRef<HTMLDivElement>(null);

  const customerNameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const provinceRef = useRef<HTMLSelectElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const paymentRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  // Fill in the signed-in customer's details once, keeping anything already typed. Delivery is in Vietnam only, so a
  // foreign phone number from the account is left out rather than shown and then refused.
  if (session.status === "signedIn" && !hasPrefilled) {
    const { customer } = session;
    const phone =
      customer.phone && isValidVietnamPhone(customer.phone)
        ? customer.phone
        : "";
    setHasPrefilled(true);
    setValues((previous) => ({
      ...previous,
      customerName: previous.customerName || customer.fullName,
      phone: previous.phone || phone,
      email: previous.email || customer.email,
    }));
  }

  const cartKey = serializeCartItems(items);
  const requestKey = `${locale}:VND:${activeDiscountCode ?? ""}:${cartKey}#${refreshNonce}`;
  const isEmpty = isLoaded && items.length === 0;

  // Guard against bfcache restoring a finished or half-submitted checkout state.
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        submittingRef.current = false;
        requestIdStateRef.current = null;
        const storedCode = readDiscountCode();
        setActiveDiscountCode(storedCode);
        setDiscountCodeInput(storedCode ?? "");
        setDiscountInputError(null);
        setSubmitDiscountError(null);
        setSubmitting(false);
        setIsRedirecting(false);
        setSubmitAuthError(null);
        setPriceChange(null);
        setUnavailableAfterSubmit(false);
        setRefreshNonce((nonce) => nonce + 1);
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, []);

  // Check in the browser whether VNPay is turned on; keep the option hidden until confirmed enabled.
  useEffect(() => {
    const controller = new AbortController();

    fetchVnPayStatus(controller.signal).then((enabled) => {
      if (!controller.signal.aborted) {
        setAcceptsVnPay(enabled);
      }
    });

    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || items.length === 0 || isRedirecting) {
      fetchIdRef.current += 1;
      return;
    }

    const controller = new AbortController();
    const fetchId = fetchIdRef.current + 1;
    fetchIdRef.current = fetchId;
    const requestItems = items;

    queueMicrotask(() => {
      if (fetchId !== fetchIdRef.current || controller.signal.aborted) {
        return;
      }

      fetchCartSummary({
        language: locale,
        currency: "VND",
        items: requestItems,
        discountCode: activeDiscountCode,
        signal: controller.signal,
      })
        .then((summary) => {
          if (fetchId !== fetchIdRef.current || controller.signal.aborted) {
            return;
          }
          if (summary.discountCode) {
            writeDiscountCode(summary.discountCode.code);
          }
          setFetchState({
            summary,
            summaryKey: requestKey,
            errorKey: null,
          });
          setPriceChange(null);
          setSubmitDiscountError(null);
          setUnavailableAfterSubmit(false);
        })
        .catch((error: unknown) => {
          if (
            fetchId !== fetchIdRef.current ||
            controller.signal.aborted ||
            isAbortError(error)
          ) {
            return;
          }
          setFetchState((previous) => ({
            ...previous,
            errorKey: requestKey,
          }));
        });
    });

    return () => {
      controller.abort();
    };
  }, [isLoaded, items, locale, activeDiscountCode, requestKey, isRedirecting]);

  useEffect(() => {
    if (priceChange) {
      priceAlertRef.current?.focus();
    }
  }, [priceChange]);

  useEffect(() => {
    if (submitDiscountError) {
      discountAlertRef.current?.focus();
    }
  }, [submitDiscountError]);

  useEffect(() => {
    if (submitAuthError) {
      authAlertRef.current?.focus();
    }
  }, [submitAuthError]);

  function focusField(fieldName: CheckoutFieldName) {
    const map: Record<CheckoutFieldName, HTMLElement | null> = {
      customerName: customerNameRef.current,
      phone: phoneRef.current,
      email: emailRef.current,
      province: provinceRef.current,
      address: addressRef.current,
      note: noteRef.current,
      paymentMethod: paymentRef.current,
      hasConsented: consentRef.current,
    };
    map[fieldName]?.focus();
  }

  function focusFirstError(errors: CheckoutFieldErrors) {
    for (const fieldName of CHECKOUT_FIELD_ORDER) {
      if (errors[fieldName]) {
        focusField(fieldName);
        return;
      }
    }
  }

  function toFieldErrors(codes: CheckoutFieldErrorCodes): CheckoutFieldErrors {
    const errors: CheckoutFieldErrors = {};
    for (const fieldName of CHECKOUT_FIELD_ORDER) {
      const code = codes[fieldName];
      if (code) errors[fieldName] = labels.errors[code];
    }
    return errors;
  }

  function updateField<K extends keyof CheckoutFormValues>(
    field: K,
    value: CheckoutFormValues[K],
  ) {
    setValues((previous) => ({ ...previous, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((previous) => {
        const next = { ...previous };
        delete next[field];
        return next;
      });
    }
    if (generalError) {
      setGeneralError(null);
    }
  }

  function handleRetryLoad() {
    setFetchState((previous) => ({ ...previous, errorKey: null }));
    setRefreshNonce((nonce) => nonce + 1);
  }

  function handleDiscountCodeInputChange(nextValue: string) {
    setDiscountCodeInput(nextValue);
    if (discountInputError) {
      setDiscountInputError(null);
    }
    if (submitDiscountError) {
      setSubmitDiscountError(null);
    }
  }

  function handleApplyDiscountCode() {
    if (submitting) return;

    const normalized = normalizeDiscountCode(discountCodeInput);
    if (!normalized) {
      setDiscountInputError(labels.discountCodeEmpty);
      return;
    }

    setDiscountInputError(null);
    setSubmitDiscountError(null);
    setPriceChange(null);
    setDiscountCodeInput(normalized);
    writeDiscountCode(normalized);

    if (normalized === activeDiscountCode) {
      setRefreshNonce((nonce) => nonce + 1);
    } else {
      setActiveDiscountCode(normalized);
    }
  }

  function handleRemoveDiscountCode() {
    if (submitting) return;

    clearDiscountCode();
    setActiveDiscountCode(null);
    setDiscountCodeInput("");
    setDiscountInputError(null);
    setSubmitDiscountError(null);
    setPriceChange(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;

    const currentSummary = fetchState.summary;
    if (!currentSummary || !currentSummary.canCheckOut) {
      return;
    }

    const nextErrors = toFieldErrors(
      validateCheckoutForm(values, acceptsBankTransfer, acceptsVnPay),
    );

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setGeneralError(labels.validationSummary);
      focusFirstError(nextErrors);
      return;
    }

    const payloadWithoutId = buildOrderSubmitPayload(
      values,
      locale,
      currentSummary,
      acceptsBankTransfer,
      acceptsVnPay,
    );
    const nextRequestIdState = resolveRequestId(
      requestIdStateRef.current,
      payloadWithoutId,
    );
    requestIdStateRef.current = nextRequestIdState;

    submittingRef.current = true;
    setSubmitting(true);
    setFieldErrors({});
    setGeneralError(null);
    setSubmitAuthError(null);
    setPriceChange(null);
    setSubmitDiscountError(null);

    const result = await placeOrder({
      ...payloadWithoutId,
      requestId: nextRequestIdState.requestId,
    });

    if (result.status === "created") {
      setIsRedirecting(true);
      const orderedIds = payloadWithoutId.items.map((item) => item.productId);
      removeCartItems(orderedIds);
      clearDiscountCode();
      saveLastOrder(result.order, payloadWithoutId.phone);
      router.replace(`/${locale}/checkout/complete`);
      return;
    }

    submittingRef.current = false;
    setSubmitting(false);

    if (result.status === "signInRequired") {
      setSubmitAuthError("signInRequired");
      return;
    }

    if (result.status === "emailNotConfirmed") {
      setSubmitAuthError("emailNotConfirmed");
      return;
    }

    if (result.status === "invalid") {
      const mappedCodes = mapServerCheckoutErrors(result.errors);
      if (mappedCodes.paymentMethod === "paymentMethodUnavailable") {
        setAcceptsVnPay(false);
        setValues((previous) =>
          previous.paymentMethod === "vnPay"
            ? { ...previous, paymentMethod: "cashOnDelivery" }
            : previous,
        );
      }
      const serverErrors = toFieldErrors(mappedCodes);
      const hasFieldErrors = Object.keys(serverErrors).length > 0;
      setFieldErrors(serverErrors);
      setGeneralError(
        hasFieldErrors ? labels.validationSummary : labels.rejectedError,
      );
      focusFirstError(serverErrors);
      return;
    }

    if (result.status === "discountCode") {
      setFetchState({
        summary: result.cart,
        summaryKey: requestKey,
        errorKey: null,
      });
      setSubmitDiscountError(result.discountCodeError);
      return;
    }

    if (result.status === "priceChanged") {
      const oldTotal = currentSummary.total;
      setFetchState({
        summary: result.cart,
        summaryKey: requestKey,
        errorKey: null,
      });
      setPriceChange({ oldTotal, newTotal: result.cart.total });
      return;
    }

    if (result.status === "itemsUnavailable") {
      setPriceChange(null);
      setUnavailableAfterSubmit(true);
      if (result.cart) {
        setFetchState({
          summary: result.cart,
          summaryKey: requestKey,
          errorKey: null,
        });
      }
      return;
    }

    if (result.status === "tooManyRequests") {
      setGeneralError(labels.tooManyRequests);
      return;
    }

    setGeneralError(labels.networkError);
  }

  if (isRedirecting || !isLoaded) {
    return <CheckoutPageSkeleton />;
  }

  const hasLoadError = !isEmpty && fetchState.errorKey === requestKey;
  const summary = fetchState.summary;

  if (
    !isEmpty &&
    !hasLoadError &&
    (summary === null || (summary.canCheckOut && session.status === "loading"))
  ) {
    return <CheckoutPageSkeleton />;
  }

  const currency: Currency = summary?.currency === "usd" ? "USD" : "VND";
  const isUpdatingSummary =
    !isEmpty &&
    summary !== null &&
    fetchState.summaryKey !== requestKey &&
    !hasLoadError;
  const submitDiscountMessage = submitDiscountError
    ? getDiscountCodeErrorMessage(
        submitDiscountError,
        currency,
        labels.discountCodeErrors,
      )
    : null;
  const summaryDiscountError =
    discountInputError ??
    submitDiscountMessage ??
    (summary?.discountCodeError
      ? getDiscountCodeErrorMessage(
          summary.discountCodeError,
          currency,
          labels.discountCodeErrors,
        )
      : null);
  const isBlocked =
    unavailableAfterSubmit || (summary !== null && !summary.canCheckOut);
  const selectedPaymentMethod: PaymentMethod = isAllowedPaymentMethod(
    values.paymentMethod,
    acceptsBankTransfer,
    acceptsVnPay,
  )
    ? values.paymentMethod
    : "cashOnDelivery";

  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/${locale}/cart`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.cart}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {labels.breadcrumb}
          </li>
        </ol>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {labels.title}
      </h1>

      {isEmpty ? (
        <section className="space-y-4 rounded-xl border border-border bg-card px-6 py-12 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShoppingBagIcon className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h2 className="text-lg font-semibold text-foreground">
              {labels.emptyHeading}
            </h2>
            <p className="mx-auto max-w-md text-sm text-muted-foreground">
              {labels.emptyDescription}
            </p>
          </div>
          <div className="pt-2">
            <Link
              href={`/${locale}`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "min-h-11 px-6 text-base font-semibold",
              )}
            >
              {labels.continueShopping}
            </Link>
          </div>
        </section>
      ) : hasLoadError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-4 text-sm text-destructive"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <AlertTriangleIcon className="size-4 shrink-0" aria-hidden="true" />
            <span>{labels.loadError}</span>
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={handleRetryLoad}
            className="min-h-10 cursor-pointer bg-background px-4 sm:min-h-9"
          >
            {labels.retry}
          </Button>
        </div>
      ) : isBlocked ? (
        <section
          role="alert"
          className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-950 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
        >
          <div className="flex items-start gap-3">
            <AlertTriangleIcon
              className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
            <div className="space-y-1.5">
              <h2 className="text-base font-semibold">
                {labels.unavailableHeading}
              </h2>
              <p className="text-sm leading-relaxed">
                {unavailableAfterSubmit
                  ? labels.itemsUnavailableAlert
                  : labels.unavailableDescription}
              </p>
            </div>
          </div>
          <div>
            <Link
              href={`/${locale}/cart`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "min-h-11 px-6 text-base font-semibold",
              )}
            >
              {labels.backToCart}
            </Link>
          </div>
        </section>
      ) : summary !== null && session.status === "guest" ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start">
          <div className="min-w-0 space-y-4">
            <section className="space-y-5 rounded-xl border border-border bg-card p-6">
              <div className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary-text">
                  <UserRoundIcon className="size-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <h2 className="text-lg font-semibold text-foreground">
                    {labels.signInRequiredHeading}
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {labels.signInRequiredDescription}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  href={getSignInHref(locale, "sign-in", `/${locale}/checkout`)}
                  className={cn(
                    buttonVariants({ size: "lg" }),
                    "min-h-11 w-full px-6 text-base font-semibold sm:w-auto",
                  )}
                >
                  {labels.account.signInTab}
                </Link>
                <Link
                  href={getSignInHref(
                    locale,
                    "register",
                    `/${locale}/checkout`,
                  )}
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                    "min-h-11 w-full px-6 sm:w-auto",
                  )}
                >
                  {labels.account.createAccount}
                </Link>
              </div>
            </section>

            <div>
              <Link
                href={`/${locale}/cart`}
                className="inline-flex min-h-11 items-center rounded-lg text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
              >
                {labels.backToCart}
              </Link>
            </div>
          </div>

          <CheckoutSummary
            summary={summary}
            currency={currency}
            labels={labels}
            discountCodeInput={discountCodeInput}
            discountCodeError={summaryDiscountError}
            isApplyingDiscountCode={isUpdatingSummary}
            onDiscountCodeInputChange={handleDiscountCodeInputChange}
            onApplyDiscountCode={handleApplyDiscountCode}
            onRemoveDiscountCode={handleRemoveDiscountCode}
            className="min-w-0 lg:sticky lg:top-[calc(var(--shop-sticky-h)+1.5rem)]"
          />
        </div>
      ) : summary !== null &&
        session.status === "signedIn" &&
        !session.customer.emailConfirmed ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start">
          <div className="min-w-0 space-y-4">
            <EmailConfirmationNotice
              locale={locale}
              email={session.customer.email}
              returnUrl={`/${locale}/checkout`}
              labels={labels.account.emailConfirmation}
              headingAs="h2"
            />

            <div>
              <Link
                href={`/${locale}/cart`}
                className="inline-flex min-h-11 items-center rounded-lg text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
              >
                {labels.backToCart}
              </Link>
            </div>
          </div>

          <CheckoutSummary
            summary={summary}
            currency={currency}
            labels={labels}
            discountCodeInput={discountCodeInput}
            discountCodeError={summaryDiscountError}
            isApplyingDiscountCode={isUpdatingSummary}
            onDiscountCodeInputChange={handleDiscountCodeInputChange}
            onApplyDiscountCode={handleApplyDiscountCode}
            onRemoveDiscountCode={handleRemoveDiscountCode}
            className="min-w-0 lg:sticky lg:top-[calc(var(--shop-sticky-h)+1.5rem)]"
          />
        </div>
      ) : summary !== null && session.status === "signedIn" ? (
        <form
          method="post"
          noValidate
          onSubmit={handleSubmit}
          className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start"
        >
          <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
            <fieldset className="space-y-4 rounded-xl border border-border bg-card p-5">
              <legend className="px-1 text-base font-semibold text-foreground">
                {labels.contactSection}
              </legend>

              <CheckoutAccountHint session={session} labels={labels.account} />

              <TextField
                ref={customerNameRef}
                label={labels.customerName}
                name="customerName"
                type="text"
                autoComplete="name"
                required
                maxLength={100}
                disabled={submitting}
                placeholder={labels.customerNamePlaceholder}
                value={values.customerName}
                error={fieldErrors.customerName}
                className="h-11 text-base sm:h-10 md:text-sm"
                onChange={(event) =>
                  updateField("customerName", event.target.value)
                }
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  ref={phoneRef}
                  label={labels.phone}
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

                <TextField
                  ref={emailRef}
                  label={labels.email}
                  name="email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  disabled={submitting}
                  placeholder={labels.emailPlaceholder}
                  value={values.email}
                  error={fieldErrors.email}
                  className="h-11 text-base sm:h-10 md:text-sm"
                  onChange={(event) => updateField("email", event.target.value)}
                />
              </div>

              <SelectField
                ref={provinceRef}
                label={labels.province}
                name="province"
                autoComplete="address-level1"
                required
                disabled={submitting}
                value={values.province}
                error={fieldErrors.province}
                className="[&_select]:h-11 [&_select]:text-base sm:[&_select]:h-10 md:[&_select]:text-sm"
                onChange={(event) =>
                  updateField("province", event.target.value)
                }
              >
                <NativeSelectOption value="">
                  {labels.provincePlaceholder}
                </NativeSelectOption>
                {VIETNAM_PROVINCES.map((province) => (
                  <NativeSelectOption key={province} value={province}>
                    {province}
                  </NativeSelectOption>
                ))}
              </SelectField>

              <TextField
                ref={addressRef}
                label={labels.address}
                name="address"
                type="text"
                autoComplete="street-address"
                required
                maxLength={400}
                disabled={submitting}
                placeholder={labels.addressPlaceholder}
                value={values.address}
                error={fieldErrors.address}
                className="h-11 text-base sm:h-10 md:text-sm"
                onChange={(event) => updateField("address", event.target.value)}
              />

              <TextareaField
                ref={noteRef}
                label={labels.note}
                name="note"
                rows={3}
                maxLength={1000}
                disabled={submitting}
                placeholder={labels.notePlaceholder}
                value={values.note}
                error={fieldErrors.note}
                className="text-base md:text-sm"
                onChange={(event) => updateField("note", event.target.value)}
              />
            </fieldset>

            <fieldset
              aria-labelledby={paymentLegendId}
              aria-describedby={
                fieldErrors.paymentMethod ? paymentErrorId : undefined
              }
              className="space-y-3 rounded-xl border border-border bg-card p-5"
            >
              <legend
                id={paymentLegendId}
                className="px-1 text-base font-semibold text-foreground"
              >
                {labels.paymentSection}
              </legend>

              <div className="space-y-3">
                <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border border-border p-3.5 transition-colors hover:bg-muted/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring">
                  <input
                    ref={paymentRef}
                    type="radio"
                    name="paymentMethod"
                    value="cashOnDelivery"
                    checked={selectedPaymentMethod === "cashOnDelivery"}
                    disabled={submitting}
                    onChange={() =>
                      updateField("paymentMethod", "cashOnDelivery")
                    }
                    className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-none"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="flex items-center gap-2 text-sm font-semibold text-foreground sm:text-base">
                      <BanknoteIcon
                        className="size-4 shrink-0 text-primary-text"
                        aria-hidden="true"
                      />
                      <span>{labels.cashOnDelivery}</span>
                    </span>
                    <p className="text-sm text-muted-foreground">
                      {labels.cashOnDeliveryDescription}
                    </p>
                  </div>
                </label>

                {acceptsBankTransfer && (
                  <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border border-border p-3.5 transition-colors hover:bg-muted/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bankTransfer"
                      checked={selectedPaymentMethod === "bankTransfer"}
                      disabled={submitting}
                      onChange={() =>
                        updateField("paymentMethod", "bankTransfer")
                      }
                      className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-none"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-foreground sm:text-base">
                        <QrCodeIcon
                          className="size-4 shrink-0 text-primary-text"
                          aria-hidden="true"
                        />
                        <span>{labels.bankTransfer}</span>
                      </span>
                      <p className="text-sm text-muted-foreground">
                        {labels.bankTransferDescription}
                      </p>
                    </div>
                  </label>
                )}

                {acceptsVnPay && (
                  <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border border-border p-3.5 transition-colors hover:bg-muted/40 has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring motion-reduce:transition-none">
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="vnPay"
                      checked={selectedPaymentMethod === "vnPay"}
                      disabled={submitting}
                      onChange={() => updateField("paymentMethod", "vnPay")}
                      className="mt-1 size-4 shrink-0 accent-primary focus-visible:outline-none"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <span className="flex items-center gap-2 text-sm font-semibold text-foreground sm:text-base">
                        <CreditCardIcon
                          className="size-4 shrink-0 text-primary-text"
                          aria-hidden="true"
                        />
                        <span>{labels.vnPay}</span>
                      </span>
                      <p className="text-sm text-muted-foreground">
                        {labels.vnPayDescription}
                      </p>
                    </div>
                  </label>
                )}
              </div>

              {fieldErrors.paymentMethod && (
                <p
                  id={paymentErrorId}
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {fieldErrors.paymentMethod}
                </p>
              )}
            </fieldset>

            <div className="space-y-2 rounded-xl border border-border bg-card p-5">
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
                  className="ui-checkbox mt-0.5"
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
          </div>

          <CheckoutSummary
            summary={summary}
            currency={currency}
            labels={labels}
            discountCodeInput={discountCodeInput}
            discountCodeError={summaryDiscountError}
            isApplyingDiscountCode={isUpdatingSummary}
            disabled={submitting}
            onDiscountCodeInputChange={handleDiscountCodeInputChange}
            onApplyDiscountCode={handleApplyDiscountCode}
            onRemoveDiscountCode={handleRemoveDiscountCode}
            className="min-w-0 lg:sticky lg:top-[calc(var(--shop-sticky-h)+1.5rem)] lg:col-start-2 lg:row-span-2 lg:row-start-1"
          />

          <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-2">
            {submitDiscountMessage && (
              <div
                ref={discountAlertRef}
                tabIndex={-1}
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <AlertTriangleIcon
                  className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <p>{submitDiscountMessage}</p>
              </div>
            )}

            {priceChange && (
              <div
                ref={priceAlertRef}
                tabIndex={-1}
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-medium text-amber-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <AlertTriangleIcon
                  className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300"
                  aria-hidden="true"
                />
                <p>
                  {formatTemplate(labels.priceChangedAlert, {
                    oldTotal: formatPrice(priceChange.oldTotal, currency),
                    newTotal: formatPrice(priceChange.newTotal, currency),
                  })}
                </p>
              </div>
            )}

            {submitAuthError === "signInRequired" && (
              <div
                ref={authAlertRef}
                tabIndex={-1}
                role="alert"
                className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangleIcon
                    className="mt-0.5 size-5 shrink-0"
                    aria-hidden="true"
                  />
                  <p className="min-w-0">{labels.signInRequiredSubmitError}</p>
                </div>
                <div className="pl-8">
                  <Link
                    href={getSignInHref(
                      locale,
                      "sign-in",
                      `/${locale}/checkout`,
                    )}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "min-h-11 bg-card text-foreground sm:min-h-9",
                    )}
                  >
                    {labels.account.signInTab}
                  </Link>
                </div>
              </div>
            )}

            {submitAuthError === "emailNotConfirmed" && (
              <div
                ref={authAlertRef}
                tabIndex={-1}
                role="alert"
                className="focus:outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-ring"
              >
                <EmailConfirmationNotice
                  locale={locale}
                  email={session.customer.email}
                  returnUrl={`/${locale}/checkout`}
                  labels={labels.account.emailConfirmation}
                  headingAs="p"
                />
              </div>
            )}

            {generalError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm font-medium text-destructive"
              >
                <AlertTriangleIcon
                  className="mt-0.5 size-5 shrink-0"
                  aria-hidden="true"
                />
                <p>{generalError}</p>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="submit"
                size="lg"
                disabled={submitting || isUpdatingSummary}
                className="min-h-12 w-full cursor-pointer px-8 text-base font-semibold sm:w-auto"
              >
                {submitting
                  ? labels.submitting
                  : priceChange || submitDiscountMessage
                    ? labels.acceptNewPriceAndSubmit
                    : labels.submit}
              </Button>

              <Link
                href={`/${locale}/cart`}
                className="inline-flex min-h-10 items-center justify-center rounded-lg text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
              >
                {labels.backToCart}
              </Link>
            </div>
          </div>
        </form>
      ) : null}
    </div>
  );
}
