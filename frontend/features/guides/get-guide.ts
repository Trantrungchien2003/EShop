import type { GuideSlug } from "@/lib/guides/guide-slugs";
import type { Locale } from "@/lib/i18n/locales";

import { GUIDES_EN } from "./guides-en";
import { GUIDES_VI } from "./guides-vi";
import type { Guide, Guides } from "./types";

const GUIDES: Record<Locale, Guides> = { vi: GUIDES_VI, en: GUIDES_EN };

export function getGuide(locale: Locale, slug: GuideSlug): Guide {
  return GUIDES[locale][slug];
}
