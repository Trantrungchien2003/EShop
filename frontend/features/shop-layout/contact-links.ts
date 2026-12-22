import type { Locale } from "@/lib/i18n/locales";
import { getStoreContactDetails } from "@/lib/store/contact-links";
import type { PublicStoreInfo } from "@/lib/store/types";

export {
  buildMailtoHref,
  buildTelHref,
  buildWhatsAppHref,
  buildZaloHref,
  getFloatingContactLinks,
  type FloatingContactKind,
  type FloatingContactLink,
} from "@/lib/store/contact-links";

export type FooterStoreDetails = {
  storeName: string | null;
  address: string | null;
  phone: string | null;
  phoneHref: string | null;
  email: string | null;
  emailHref: string | null;
  taxCode: string | null;
};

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
