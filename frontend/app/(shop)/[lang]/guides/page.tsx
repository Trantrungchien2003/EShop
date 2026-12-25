import type { Metadata } from "next";

import { GuidesHubView } from "@/features/guides/components/guides-hub-view";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildSharedAlternates } from "@/lib/site-url";

export async function generateMetadata(): Promise<Metadata> {
  const [locale, { guides }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);
  return {
    title: guides.title,
    description: guides.intro,
    alternates: buildSharedAlternates(locale, "/guides"),
  };
}

export default GuidesHubView;
