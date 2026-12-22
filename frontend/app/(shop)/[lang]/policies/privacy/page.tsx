import type { Metadata } from "next";

import { PolicyPageView } from "@/features/content/components/policy-page-view";
import {
  getPolicyContent,
  getStoreContactLabels,
} from "@/features/content/get-content";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildSharedAlternates } from "@/lib/site-url";

const SUB_PATH = "/policies/privacy";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const content = getPolicyContent(locale, "privacy");

  return {
    title: content.title,
    description: content.description,
    alternates: buildSharedAlternates(locale, SUB_PATH),
  };
}

export default async function PrivacyPolicyPage() {
  const [locale, { catalog }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <PolicyPageView
      locale={locale}
      content={getPolicyContent(locale, "privacy")}
      contactLabels={getStoreContactLabels(locale)}
      breadcrumbNavLabel={catalog.breadcrumb}
      homeLabel={catalog.home}
    />
  );
}
