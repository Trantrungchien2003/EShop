import { Suspense } from "react";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

import type { PolicyPageContent, StoreContactLabels } from "../types";
import { ContentBreadcrumb } from "./content-breadcrumb";
import {
  StoreContactList,
  StoreContactListSkeleton,
} from "./store-contact-card";

type PolicyPageViewProps = {
  locale: Locale;
  content: PolicyPageContent;
  contactLabels: StoreContactLabels;
  breadcrumbNavLabel: string;
  homeLabel: string;
};

export function PolicyPageView({
  locale,
  content,
  contactLabels,
  breadcrumbNavLabel,
  homeLabel,
}: PolicyPageViewProps) {
  return (
    <div className="space-y-6">
      <ContentBreadcrumb
        locale={locale}
        navLabel={breadcrumbNavLabel}
        homeLabel={homeLabel}
        currentLabel={content.breadcrumb}
      />

      <article className="max-w-prose space-y-8">
        <header className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {content.title}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {content.intro}
          </p>
        </header>

        <div className="space-y-7">
          {content.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="text-sm leading-relaxed text-foreground/90 sm:text-base"
                >
                  {paragraph}
                </p>
              ))}
              {section.items && section.items.length > 0 && (
                <ul className="space-y-2 pl-5 text-sm leading-relaxed text-foreground/90 sm:text-base">
                  {section.items.map((item) => (
                    <li key={item} className="list-disc">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {content.relatedLinks.length > 0 && (
          <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-6">
            {content.relatedLinks.map((link) => (
              <Link
                key={link.subPath}
                href={`/${locale}${link.subPath}`}
                className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
              >
                <span>{link.label}</span>
                <ArrowRightIcon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        )}

        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {content.contactHeading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {content.contactIntro}
            </p>
          </div>

          <Suspense fallback={<StoreContactListSkeleton />}>
            <StoreContactList locale={locale} labels={contactLabels} />
          </Suspense>

          <div className="pt-1">
            <Link
              href={`/${locale}/contact`}
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              <span>{content.contactPageLinkLabel}</span>
              <ArrowRightIcon className="size-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>

        <p className="text-sm text-muted-foreground">{content.lastUpdated}</p>
      </article>
    </div>
  );
}
