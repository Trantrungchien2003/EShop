import { Suspense } from "react";
import type { Metadata } from "next";

import { FreshContent } from "@/components/fresh-content";
import { WarrantyCheckSkeleton } from "@/features/warranty/components/warranty-check-skeleton";
import { WarrantyCheckView } from "@/features/warranty/components/warranty-check-view";
import type { WarrantyCheckLabels } from "@/features/warranty/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildSharedAlternates } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { warrantyCheck }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return {
    title: warrantyCheck.title,
    description: warrantyCheck.description,
    alternates: buildSharedAlternates(locale, "/warranty-check"),
  };
}

async function WarrantyCheckPageContent() {
  const [locale, dictionary] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  const labels: WarrantyCheckLabels = {
    ...dictionary.warrantyCheck,
    home: dictionary.catalog.home,
    breadcrumbNav: dictionary.catalog.breadcrumb,
  };

  return (
    <FreshContent>
      <WarrantyCheckView locale={locale} labels={labels} />
    </FreshContent>
  );
}

export default function WarrantyCheckPage() {
  return (
    <Suspense fallback={<WarrantyCheckSkeleton />}>
      <WarrantyCheckPageContent />
    </Suspense>
  );
}
