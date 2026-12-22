import type { Locale } from "@/lib/i18n/locales";
import type { Region } from "@/lib/region/region";
import {
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  buildZaloHref,
  getStoreContactDetails,
} from "@/lib/store/contact-links";
import type { PublicStoreInfo } from "@/lib/store/types";

export {
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  buildZaloHref,
} from "@/lib/store/contact-links";

export type FloatingContactKind = "zalo" | "call" | "whatsApp" | "email";

export type FloatingContactLink = {
  kind: FloatingContactKind;
  href: string;
  external: boolean;
};

export type FooterStoreDetails = {
  storeName: string | null;
  address: string | null;
  phone: string | null;
  phoneHref: string | null;
  email: string | null;
  emailHref: string | null;
  taxCode: string | null;
};

/**
 * Chooses the floating contact links for the visitor's region:
 * - vn: Zalo when zaloPhone is set, and call when phone is set.
 * - international: WhatsApp when whatsAppPhone is set, otherwise email when email is set.
 */
export function getFloatingContactLinks(
  store: PublicStoreInfo | null,
  region: Region,
): FloatingContactLink[] {
  if (!store) return [];

  if (region === "vn") {
    const links: FloatingContactLink[] = [];
    const zaloHref = buildZaloHref(store.zaloPhone);
    if (zaloHref) {
      links.push({ kind: "zalo", href: zaloHref, external: true });
    }
    const telHref = buildTelHref(store.phone);
    if (telHref) {
      links.push({ kind: "call", href: telHref, external: false });
    }
    return links;
  }

  const whatsAppHref = buildWhatsAppHref(store.whatsAppPhone);
  if (whatsAppHref) {
    return [{ kind: "whatsApp", href: whatsAppHref, external: true }];
  }

  const emailHref = buildMailtoHref(store.email);
  if (emailHref) {
    return [{ kind: "email", href: emailHref, external: false }];
  }

  return [];
}

/** Extracts visible footer contact details from store settings, or null when nothing is set. */
export function getFooterStoreDetails(
  store: PublicStoreInfo | null,
  locale: Locale,
): FooterStoreDetails | null {
  const details = getStoreContactDetails(store, locale);
  if (
    !details ||
    (!details.storeName &&
      !details.address &&
      !details.phone &&
      !details.email &&
      !details.taxCode)
  ) {
    return null;
  }

  return {
    storeName: details.storeName,
    address: details.address,
    phone: details.phone,
    phoneHref: details.phoneHref,
    email: details.email,
    emailHref: details.emailHref,
    taxCode: details.taxCode,
  };
}
