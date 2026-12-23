import { Suspense } from "react";
import {
  BoxesIcon,
  FileTextIcon,
  PackageSearchIcon,
  PhoneIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";

import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { getStoreContactDetails } from "@/lib/store/contact-links";
import { getPublicStore } from "@/lib/store/get-public-store";

type UtilityStripProps = {
  locale: Locale;
  labels: {
    navLabel: string;
    orderTracking: string;
    warrantyCheck: string;
    quoteRequest: string;
    bundleBuilder: string;
    callStore: string;
  };
};

async function UtilityStripPhone({
  locale,
  callStoreTemplate,
}: {
  locale: Locale;
  callStoreTemplate: string;
}) {
  const store = await getPublicStore();
  const details = getStoreContactDetails(store, locale);
  if (!details?.phone || !details.phoneHref) return null;

  return (
    <a
      href={details.phoneHref}
      aria-label={formatTemplate(callStoreTemplate, { phone: details.phone })}
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-bold text-primary transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
    >
      <PhoneIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="price">{details.phone}</span>
    </a>
  );
}

/** Static top utility bar above the sticky blue header; hidden below 768px. */
export function UtilityStrip({ locale, labels }: UtilityStripProps) {
  return (
    <div className="hidden border-b border-border bg-[#f4f9ff] text-[#2b4763] md:block">
      <div className="page-width flex h-9 items-center justify-between gap-4">
        <nav aria-label={labels.navLabel} className="min-w-0">
          <ul className="flex items-center gap-1 lg:gap-2">
            <li>
              <Link
                href={`/${locale}/order-tracking`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[#2b4763] transition-colors hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <PackageSearchIcon
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{labels.orderTracking}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/warranty-check`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[#2b4763] transition-colors hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <ShieldCheckIcon
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{labels.warrantyCheck}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/quote-request`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[#2b4763] transition-colors hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <FileTextIcon
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{labels.quoteRequest}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/bundle-builder`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-[#2b4763] transition-colors hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <BoxesIcon
                  className="size-3.5 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>{labels.bundleBuilder}</span>
              </Link>
            </li>
          </ul>
        </nav>

        <Suspense fallback={null}>
          <UtilityStripPhone
            locale={locale}
            callStoreTemplate={labels.callStore}
          />
        </Suspense>
      </div>
    </div>
  );
}
