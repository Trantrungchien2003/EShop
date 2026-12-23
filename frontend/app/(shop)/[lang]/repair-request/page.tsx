import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { FreshContent } from "@/components/fresh-content";
import { RepairRequestForm } from "@/features/repairs/components/repair-request-form";
import { RepairRequestSkeleton } from "@/features/repairs/components/repair-skeleton";
import { isFromChatParam } from "@/features/repairs/repair-request";
import type { RepairRequestLabels } from "@/features/repairs/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { getRegion } from "@/lib/region/get-region";
import { buildSharedAlternates } from "@/lib/site-url";
import { getFloatingContactLinks } from "@/lib/store/contact-links";
import { getPublicStore } from "@/lib/store/get-public-store";

type RepairRequestPageProps = PageProps<"/[lang]/repair-request">;

export async function generateMetadata({
  searchParams,
}: RepairRequestPageProps): Promise<Metadata> {
  const [locale, resolvedSearchParams, { repairRequest }] = await Promise.all([
    getLocale(),
    searchParams,
    getDictionary(),
  ]);

  if (isFromChatParam(resolvedSearchParams)) {
    return {
      title: repairRequest.title,
      description: repairRequest.description,
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  return {
    title: repairRequest.title,
    description: repairRequest.description,
    alternates: buildSharedAlternates(locale, "/repair-request"),
  };
}

async function RepairRequestPageContent({
  searchParams,
}: RepairRequestPageProps) {
  const [locale, resolvedSearchParams, dictionary, region, store] =
    await Promise.all([
      getLocale(),
      searchParams,
      getDictionary(),
      getRegion(),
      getPublicStore(),
    ]);

  const fromChat = isFromChatParam(resolvedSearchParams);
  const contactLinks = getFloatingContactLinks(store, region);
  const labels: RepairRequestLabels = {
    ...dictionary.repairRequest,
    home: dictionary.catalog.home,
    breadcrumbNav: dictionary.catalog.breadcrumb,
  };

  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-11 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {labels.breadcrumb}
          </li>
        </ol>
      </nav>

      <div className="max-w-2xl space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {labels.title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {labels.intro}
          </p>
        </div>

        <FreshContent>
          <RepairRequestForm
            key={fromChat ? "chat" : "direct"}
            locale={locale}
            fromChat={fromChat}
            contactLinks={contactLinks}
            labels={labels}
          />
        </FreshContent>
      </div>
    </div>
  );
}

export default function RepairRequestPage(props: RepairRequestPageProps) {
  return (
    <Suspense fallback={<RepairRequestSkeleton />}>
      <RepairRequestPageContent {...props} />
    </Suspense>
  );
}
