import type { Metadata } from "next";

import { AboutPageView } from "@/features/content/components/about-page-view";
import { getAboutContent } from "@/features/content/get-content";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildSharedAlternates } from "@/lib/site-url";

const SUB_PATH = "/about";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const content = getAboutContent(locale);

  return {
    title: content.title,
    description: content.description,
    alternates: buildSharedAlternates(locale, SUB_PATH),
  };
}

export default async function AboutPage() {
  const [locale, { catalog }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    <AboutPageView
      locale={locale}
      content={getAboutContent(locale)}
      breadcrumbNavLabel={catalog.breadcrumb}
      homeLabel={catalog.home}
    />
  );
}
