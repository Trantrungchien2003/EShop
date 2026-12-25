import { Suspense, type ReactNode } from "react";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

import type { ContactPageContent, StoreContactLabels } from "../types";
import { ContentBreadcrumb } from "./content-breadcrumb";
import {
  StoreContactList,
  StoreContactListSkeleton,
} from "./store-contact-card";

type ContactPageViewProps = {
  locale: Locale;
  content: ContactPageContent;
  contactLabels: StoreContactLabels;
  breadcrumbNavLabel: string;
  homeLabel: string;
  children: ReactNode;
};

export function ContactPageView({
  locale,
  content,
  contactLabels,
  breadcrumbNavLabel,
  homeLabel,
  children,
}: ContactPageViewProps) {
  return (
    <div className="space-y-6">
      <ContentBreadcrumb
        locale={locale}
        navLabel={breadcrumbNavLabel}
        homeLabel={homeLabel}
        currentLabel={content.breadcrumb}
      />

      <header className="max-w-prose space-y-2">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {content.title}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          {content.intro}
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        <section className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6 lg:col-span-5">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {content.detailsHeading}
          </h2>

          <Suspense fallback={<StoreContactListSkeleton />}>
            <StoreContactList
              locale={locale}
              labels={contactLabels}
              emptyMessage={content.emptyStoreNotice}
            />
          </Suspense>

          <div className="border-t border-border pt-4">
            <Link
              href={`/${locale}/quote-request`}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              <span>{content.quoteLinkLabel}</span>
              <ArrowRightIcon className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <section className="min-w-0 space-y-4 lg:col-span-7">
          <div className="max-w-prose space-y-1.5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
              {content.formHeading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {content.formDescription}
            </p>
          </div>
          {children}
        </section>
      </div>
    </div>
  );
}
