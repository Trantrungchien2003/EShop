import { hasLocale, type Locale } from "@/lib/i18n/locales";

/** The pages that sign in or set a password: going back to one of them after signing in would make no sense. */
const SIGN_IN_PAGES = new Set([
  "/sign-in",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/confirm-email",
]);

export function getAccountHref(locale: Locale): string {
  return `/${locale}/account`;
}

export function getWishlistHref(locale: Locale): string {
  return `/${locale}/account/wishlist`;
}

export function getAccountOrderHref(locale: Locale, code: string): string {
  return `/${locale}/account/orders/${encodeURIComponent(code)}`;
}

/**
 * The shop page to open after signing in or registering, the customer's account when there is none. The value comes
 * from the address bar, so only a page of this shop in one of its languages is kept: a link must never send a
 * customer to another site after they enter their password.
 */
export function getSafeReturnUrl(value: unknown, locale: Locale): string {
  const fallback = getAccountHref(locale);
  if (typeof value !== "string" || value === "") return fallback;

  const base = "http://localhost";
  const url = URL.parse(value, base);
  if (url?.origin !== base) return fallback;

  const [, first = "", ...rest] = url.pathname.split("/");
  if (!hasLocale(first)) return fallback;

  const subPath = `/${rest.join("/")}`.replace(/\/+$/, "");
  if (SIGN_IN_PAGES.has(subPath)) return fallback;
  return url.pathname + url.search;
}

/** A sign-in or registration link that comes back to the given page afterwards. */
export function getSignInHref(
  locale: Locale,
  page: "sign-in" | "register",
  returnUrl?: string | null,
): string {
  const path = `/${locale}/${page}`;
  if (!returnUrl) return path;

  const safe = getSafeReturnUrl(returnUrl, locale);
  if (safe === getAccountHref(locale)) return path;
  return `${path}?${new URLSearchParams({ returnUrl: safe }).toString()}`;
}
