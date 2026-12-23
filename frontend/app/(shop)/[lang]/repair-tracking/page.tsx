import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { RepairTrackingSkeleton } from "@/features/repairs/components/repair-skeleton";
import { RepairTrackingView } from "@/features/repairs/components/repair-tracking-view";
import type { RepairTrackingLabels } from "@/features/repairs/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildSharedAlternates } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { repairTracking }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return {
    title: repairTracking.title,
    description: repairTracking.description,
    alternates: buildSharedAlternates(locale, "/repair-tracking"),
    robots: {
      index: false,
      follow: true,
    },
  };
}

async function RepairTrackingPageContent() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  const labels: RepairTrackingLabels = {
    ...dictionary.repairTracking,
    home: dictionary.catalog.home,
    breadcrumbNav: dictionary.catalog.breadcrumb,
  };

  return (
    <FreshContent>
      <RepairTrackingView locale={locale} labels={labels} />
    </FreshContent>
  );
}

export default function RepairTrackingPage() {
  return (
    <Suspense fallback={<RepairTrackingSkeleton />}>
      <RepairTrackingPageContent />
    </Suspense>
  );
}
