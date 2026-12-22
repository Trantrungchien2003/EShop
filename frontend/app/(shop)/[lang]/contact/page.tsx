import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { ContactPageView } from "@/features/content/components/contact-page-view";
import {
  getContactContent,
  getStoreContactLabels,
} from "@/features/content/get-content";
import { LeadForm } from "@/features/leads/components/lead-form";
import { getInternationalCountries } from "@/features/leads/countries";
import type { LeadFormLabels } from "@/features/leads/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { buildSharedAlternates } from "@/lib/site-url";

const SUB_PATH = "/contact";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const content = getContactContent(locale);

  return {
    title: content.title,
    description: content.description,
    alternates: buildSharedAlternates(locale, SUB_PATH),
  };
}

function ContactFormSkeleton() {
  return (
    <div
      aria-busy="true"
      className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-xs sm:p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <div className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
      <div className="h-24 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      <div className="h-11 w-44 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
    </div>
  );
}

async function ContactConsultationForm({
  locale,
  labels,
}: {
  locale: Locale;
  labels: LeadFormLabels;
}) {
  const region = await getRegion();
  const countries =
    region === "international" ? getInternationalCountries(locale) : [];

  return (
    <FreshContent>
      <LeadForm
        key={region}
        locale={locale}
        region={region}
        source="consultationForm"
        countries={countries}
        labels={labels}
      />
    </FreshContent>
  );
}

export default async function ContactPage() {
  const [locale, { catalog, leads }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <ContactPageView
      locale={locale}
      content={getContactContent(locale)}
      contactLabels={getStoreContactLabels(locale)}
      breadcrumbNavLabel={catalog.breadcrumb}
      homeLabel={catalog.home}
    >
      <Suspense fallback={<ContactFormSkeleton />}>
        <ContactConsultationForm locale={locale} labels={leads} />
      </Suspense>
    </ContactPageView>
  );
}
