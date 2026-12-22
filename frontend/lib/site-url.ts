import type { Metadata } from "next";

import type { Locale } from "@/lib/i18n/locales";

export const DEFAULT_SITE_URL = "http://localhost:3000";

/** Normalizes SITE_URL to an http(s) URL without a trailing slash. */
export function normalizeSiteUrl(value: string | undefined): string {
  const trimmed = value?.trim();
  if (!trimmed) return DEFAULT_SITE_URL;

  const candidate = trimmed.replace(/\/+$/, "");
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return DEFAULT_SITE_URL;
    }
    return candidate;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/** Reads the public site address from SITE_URL, without a trailing slash. */
export function getSiteUrl(): string {
  return normalizeSiteUrl(process.env.SITE_URL);
}

/** Resolves a site-relative path against SITE_URL; absolute http(s) URLs pass through. */
export function toAbsoluteUrl(
  pathOrUrl: string,
  siteUrl: string = getSiteUrl(),
): string {
  const trimmed = pathOrUrl.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const baseUrl = normalizeSiteUrl(siteUrl);
  const normalizedPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${baseUrl}${normalizedPath}`;
}

/** Builds canonical and vi/en/x-default hreflang links for a bilingual route. */
export function buildLanguageAlternates(
  locale: Locale,
  paths: { vi: string; en: string },
): NonNullable<Metadata["alternates"]> {
  return {
    canonical: paths[locale],
    languages: {
      vi: paths.vi,
      en: paths.en,
      "x-default": paths.vi,
    },
  };
}

/** Builds canonical and hreflang links when Vietnamese and English share a path under /[lang]. */
export function buildSharedAlternates(
  locale: Locale,
  subPath = "",
): NonNullable<Metadata["alternates"]> {
  return buildLanguageAlternates(locale, {
    vi: `/vi${subPath}`,
    en: `/en${subPath}`,
  });
}
