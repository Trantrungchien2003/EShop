import {
  Building2Icon,
  FileTextIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
} from "lucide-react";

import type { Locale } from "@/lib/i18n/locales";
import { getStoreContactDetails } from "@/lib/store/contact-links";
import { getPublicStore } from "@/lib/store/get-public-store";

import type { StoreContactLabels } from "../types";

type StoreContactListProps = {
  locale: Locale;
  labels: StoreContactLabels;
  emptyMessage?: string;
};

export async function StoreContactList({
  locale,
  labels,
  emptyMessage,
}: StoreContactListProps) {
  const store = await getPublicStore();
  const details = getStoreContactDetails(store, locale);

  if (!details) {
    if (!emptyMessage) return null;
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  const hasDetailRows = Boolean(
    details.address ||
    (details.phone && details.phoneHref) ||
    (details.zaloPhone && details.zaloHref) ||
    (details.whatsAppPhone && details.whatsAppHref) ||
    (details.email && details.emailHref) ||
    details.taxCode,
  );

  return (
    <div className="space-y-3 text-sm">
      {details.storeName && (
        <p className="flex items-start gap-2.5 font-semibold text-foreground">
          <Building2Icon
            className="mt-0.5 size-4 shrink-0 text-primary-text"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 break-words">
            {details.storeName}
          </span>
        </p>
      )}

      {hasDetailRows && (
        <dl className="space-y-3">
          {details.address && (
            <div className="flex items-start gap-2.5">
              <MapPinIcon
                className="mt-0.5 size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {labels.address}
                </dt>
                <dd className="leading-relaxed break-words text-foreground">
                  {details.address}
                </dd>
              </div>
            </div>
          )}

          {details.phone && details.phoneHref && (
            <div className="flex items-start gap-2.5">
              <PhoneIcon
                className="mt-0.5 size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {labels.phone}
                </dt>
                <dd>
                  <a
                    href={details.phoneHref}
                    className="inline-flex min-h-10 items-center font-medium break-all text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                  >
                    {details.phone}
                  </a>
                </dd>
              </div>
            </div>
          )}

          {details.zaloPhone && details.zaloHref && (
            <div className="flex items-start gap-2.5">
              <MessageCircleIcon
                className="mt-0.5 size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {labels.zalo}
                </dt>
                <dd>
                  <a
                    href={details.zaloHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center font-medium break-all text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                  >
                    {details.zaloPhone} ({labels.chatZalo})
                  </a>
                </dd>
              </div>
            </div>
          )}

          {details.whatsAppPhone && details.whatsAppHref && (
            <div className="flex items-start gap-2.5">
              <MessageCircleIcon
                className="mt-0.5 size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {labels.whatsApp}
                </dt>
                <dd>
                  <a
                    href={details.whatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center font-medium break-all text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                  >
                    {details.whatsAppPhone} ({labels.chatWhatsApp})
                  </a>
                </dd>
              </div>
            </div>
          )}

          {details.email && details.emailHref && (
            <div className="flex items-start gap-2.5">
              <MailIcon
                className="mt-0.5 size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {labels.email}
                </dt>
                <dd>
                  <a
                    href={details.emailHref}
                    className="inline-flex min-h-10 items-center font-medium break-all text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
                  >
                    {details.email}
                  </a>
                </dd>
              </div>
            </div>
          )}

          {details.taxCode && (
            <div className="flex items-start gap-2.5">
              <FileTextIcon
                className="mt-0.5 size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  {labels.taxCode}
                </dt>
                <dd className="font-mono break-all text-foreground">
                  {details.taxCode}
                </dd>
              </div>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}

export function StoreContactListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      <div className="h-5 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-4 w-full max-w-xs animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-4 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
    </div>
  );
}
