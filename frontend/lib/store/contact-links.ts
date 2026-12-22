import type { Locale } from "@/lib/i18n/locales";
import type { Region } from "@/lib/region/region";

import type { PublicStoreInfo } from "./types";

export type FloatingContactKind = "zalo" | "call" | "whatsApp" | "email";

export type FloatingContactLink = {
  kind: FloatingContactKind;
  href: string;
  external: boolean;
};

export type StoreContactDetails = {
  storeName: string | null;
  address: string | null;
  phone: string | null;
  phoneHref: string | null;
  zaloPhone: string | null;
  zaloHref: string | null;
  whatsAppPhone: string | null;
  whatsAppHref: string | null;
  email: string | null;
  emailHref: string | null;
  taxCode: string | null;
};

function trimToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** Builds a https://zalo.me/<digits> link from a phone number, or null when empty. */
export function buildZaloHref(phone: string | null | undefined): string | null {
  const trimmed = trimToNull(phone);
  if (!trimmed) return null;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length > 0 ? `https://zalo.me/${digits}` : null;
}

/** Builds a tel: link keeping an optional leading + and digits only, or null when empty. */
export function buildTelHref(phone: string | null | undefined): string | null {
  const trimmed = trimToNull(phone);
  if (!trimmed) return null;
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 0) return null;
  return `tel:${hasPlus ? "+" : ""}${digits}`;
}

/**
 * Builds a https://wa.me/<digits> link with country code.
 * Vietnamese local numbers starting with 0 become 84..., and 00-prefixed international numbers drop 00.
 */
export function buildWhatsAppHref(
  phone: string | null | undefined,
): string | null {
  const trimmed = trimToNull(phone);
  if (!trimmed) return null;

  let digits = trimmed.replace(/\D/g, "");
  if (digits.length === 0) return null;

  if (trimmed.startsWith("00")) {
    digits = digits.slice(2);
  } else if (digits.startsWith("0")) {
    digits = `84${digits.slice(1)}`;
  }

  return digits.length > 0 ? `https://wa.me/${digits}` : null;
}

/** Builds a mailto: link from an email address, or null when empty. */
export function buildMailtoHref(
  email: string | null | undefined,
): string | null {
  const trimmed = trimToNull(email);
  return trimmed ? `mailto:${trimmed}` : null;
}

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

/** Extracts visible contact details from store settings, or null when nothing is set. */
export function getStoreContactDetails(
  store: PublicStoreInfo | null,
  locale: Locale,
): StoreContactDetails | null {
  if (!store) return null;

  const otherLocale: Locale = locale === "vi" ? "en" : "vi";
  const storeName = trimToNull(store.storeName);
  const address =
    trimToNull(store.address[locale]) ?? trimToNull(store.address[otherLocale]);
  const phone = trimToNull(store.phone);
  const phoneHref = buildTelHref(phone);
  const zaloPhone = trimToNull(store.zaloPhone);
  const zaloHref = buildZaloHref(zaloPhone);
  const whatsAppPhone = trimToNull(store.whatsAppPhone);
  const whatsAppHref = buildWhatsAppHref(whatsAppPhone);
  const email = trimToNull(store.email);
  const emailHref = buildMailtoHref(email);
  const taxCode = trimToNull(store.taxCode);

  if (
    !storeName &&
    !address &&
    !phone &&
    !zaloPhone &&
    !whatsAppPhone &&
    !email &&
    !taxCode
  ) {
    return null;
  }

  return {
    storeName,
    address,
    phone,
    phoneHref,
    zaloPhone,
    zaloHref,
    whatsAppPhone,
    whatsAppHref,
    email,
    emailHref,
    taxCode,
  };
}
