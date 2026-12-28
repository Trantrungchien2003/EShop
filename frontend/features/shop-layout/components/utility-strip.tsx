import { Suspense } from "react";
import {
  BookOpenIcon,
  BoxesIcon,
  FileTextIcon,
  NewspaperIcon,
  PackageSearchIcon,
  PhoneIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";

import { formatTemplate } from "@/lib/format-template";
import { getDictionary } from "@/lib/i18n/get-dictionary";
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
      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 text-xs font-bold text-primary-text transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
    >
      <PhoneIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span className="max-w-32 truncate price xl:max-w-56">
        {details.phone}
      </span>
    </a>
  );
}

/** Static top utility bar above the sticky red header; hidden below 768px. */
export async function UtilityStrip({ locale, labels }: UtilityStripProps) {
  const { articles, guides } = await getDictionary();
  return (
    <div className="hidden border-b border-border bg-card text-foreground/80 md:block">
      <div className="page-width flex h-9 items-center justify-between gap-2 whitespace-nowrap">
        <nav aria-label={labels.navLabel} className="min-w-0">
          <ul className="flex items-center gap-1 xl:gap-2 max-lg:[&_a]:px-1 max-[54rem]:[&>li:not(:last-child)_svg]:hidden">
            <li>
              <Link
                href={`/${locale}/order-tracking`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <PackageSearchIcon
                  className="size-3.5 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span>{labels.orderTracking}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/warranty-check`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <ShieldCheckIcon
                  className="size-3.5 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span>{labels.warrantyCheck}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/quote-request`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <FileTextIcon
                  className="size-3.5 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span>{labels.quoteRequest}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/bundle-builder`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <BoxesIcon
                  className="size-3.5 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span>{labels.bundleBuilder}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/articles`}
                className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <NewspaperIcon
                  className="size-3.5 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span>{articles.title}</span>
              </Link>
            </li>
            <li>
              <Link
                href={`/${locale}/guides`}
                title={guides.title}
                className="inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
              >
                <BookOpenIcon
                  className="size-3.5 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span className="sr-only lg:not-sr-only">{guides.title}</span>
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
