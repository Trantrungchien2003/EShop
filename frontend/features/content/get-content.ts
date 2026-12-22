import type { Locale } from "@/lib/i18n/locales";

import { CONTENT_EN } from "./content-en";
import { CONTENT_VI } from "./content-vi";
import type {
  AboutPageContent,
  ContactPageContent,
  PolicyPageContent,
  PolicySlug,
  SiteContentBundle,
  StoreContactLabels,
} from "./types";

const CONTENT_BY_LOCALE: Record<Locale, SiteContentBundle> = {
  vi: CONTENT_VI,
  en: CONTENT_EN,
};

export function getSiteContent(locale: Locale): SiteContentBundle {
  return CONTENT_BY_LOCALE[locale];
}

export function getPolicyContent(
  locale: Locale,
  slug: PolicySlug,
): PolicyPageContent {
  return CONTENT_BY_LOCALE[locale].policies[slug];
}

export function getAboutContent(locale: Locale): AboutPageContent {
  return CONTENT_BY_LOCALE[locale].about;
}

export function getContactContent(locale: Locale): ContactPageContent {
  return CONTENT_BY_LOCALE[locale].contact;
}

export function getStoreContactLabels(locale: Locale): StoreContactLabels {
  return CONTENT_BY_LOCALE[locale].contactLabels;
}
