import { GUIDE_SLUGS } from "@/lib/guides/guide-slugs";
import type { Locale } from "@/lib/i18n/locales";

export type CategorySlugPair = {
  vi: string;
  en: string;
};

const SHARED_PATHS = new Set([
  "/search",
  "/on-sale",
  "/bundle-builder",
  "/compare",
  "/quote-request",
  "/cart",
  "/checkout",
  "/checkout/complete",
  "/payment-result",
  "/order-tracking",
  "/warranty-check",
  "/repair-request",
  "/repair-tracking",
  "/articles",
  "/about",
  "/contact",
  "/guides",
  ...GUIDE_SLUGS.map((slug) => `/guides/${slug}`),
  "/policies/warranty",
  "/policies/returns",
  "/policies/shipping-payment",
  "/policies/privacy",
  "/sign-in",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/confirm-email",
  "/account",
  "/account/wishlist",
]);

function formatQuery(search: string): string {
  if (!search) return "";
  return search.startsWith("?") ? search : `?${search}`;
}

/**
 * Maps the current route to the other language. Category pages keep the matching
 * translated slug and query string; product pages keep the slug and drop the query
 * so the destination page can redirect to the translated slug; shared customer paths
 * (/search, /on-sale, /bundle-builder, /quote-request, /cart, /checkout,
 * /checkout/complete, /payment-result, /order-tracking, /warranty-check, the account and sign-in pages) keep
 * their path and query string, and so does an order in the account; other
 * pages go to the other language's home.
 */
export function getSwitchLanguageHref(
  pathname: string,
  search: string,
  currentLocale: Locale,
  categories: readonly CategorySlugPair[],
): string {
  const otherLocale: Locale = currentLocale === "vi" ? "en" : "vi";
  const normalizedPath = pathname.replace(/\/+$/, "");
  const localePrefix = `/${currentLocale}`;

  if (normalizedPath.startsWith(`${localePrefix}/`)) {
    const subPath = normalizedPath.slice(localePrefix.length);
    if (SHARED_PATHS.has(subPath)) {
      return `/${otherLocale}${subPath}${formatQuery(search)}`;
    }
  }

  const categoryPrefix = `/${currentLocale}/categories/`;
  if (pathname.startsWith(categoryPrefix)) {
    const rawSlug = pathname.slice(categoryPrefix.length).replace(/\/+$/, "");
    if (rawSlug && !rawSlug.includes("/")) {
      let decodedSlug = rawSlug;
      try {
        decodedSlug = decodeURIComponent(rawSlug);
      } catch {
        // Keep raw slug if the URL has malformed percent-encoding.
      }

      const matched = categories.find(
        (category) => category[currentLocale] === decodedSlug,
      );
      if (matched) {
        return `/${otherLocale}/categories/${matched[otherLocale]}${formatQuery(search)}`;
      }
    }
  }

  const accountOrderPrefix = `/${currentLocale}/account/orders/`;
  if (normalizedPath.startsWith(accountOrderPrefix)) {
    const code = normalizedPath.slice(accountOrderPrefix.length);
    if (code && !code.includes("/")) {
      return `/${otherLocale}/account/orders/${code}`;
    }
  }

  for (const section of ["products", "articles"]) {
    const prefix = `/${currentLocale}/${section}/`;
    if (!normalizedPath.startsWith(prefix)) continue;
    const rawSlug = normalizedPath.slice(prefix.length);
    if (rawSlug && !rawSlug.includes("/")) {
      return `/${otherLocale}/${section}/${rawSlug}`;
    }
  }

  return `/${otherLocale}`;
}
