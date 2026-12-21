import type { Locale } from "@/lib/i18n/locales";

export type CategorySlugPair = {
  vi: string;
  en: string;
};

/**
 * Maps the current route to the other language. Category pages keep the matching
 * translated slug and query string; other pages go to the other language's home.
 */
export function getSwitchLanguageHref(
  pathname: string,
  search: string,
  currentLocale: Locale,
  categories: readonly CategorySlugPair[],
): string {
  const otherLocale: Locale = currentLocale === "vi" ? "en" : "vi";
  const prefix = `/${currentLocale}/categories/`;

  if (pathname.startsWith(prefix)) {
    const rawSlug = pathname.slice(prefix.length).replace(/\/+$/, "");
    if (rawSlug && !rawSlug.includes("/")) {
      let decodedSlug = rawSlug;
      try {
        decodedSlug = decodeURIComponent(rawSlug);
      } catch {
        // Keep raw slug if the URL has malformed percent-encoding.
      }

      const matched = categories.find(
        (category) => category[currentLocale] === decodedSlug,
      );
      if (matched) {
        const query = search
          ? search.startsWith("?")
            ? search
            : `?${search}`
          : "";
        return `/${otherLocale}/categories/${matched[otherLocale]}${query}`;
      }
    }
  }

  return `/${otherLocale}`;
}
