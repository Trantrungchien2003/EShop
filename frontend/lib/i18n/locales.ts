export const LOCALES = ["vi", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "vi";

export function hasLocale(value: string | undefined): value is Locale {
  return LOCALES.some((locale) => locale === value);
}

/**
 * Picks the supported language the browser prefers most. Visitors whose
 * browser lists only other languages get English.
 */
export function pickLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage?.trim()) return DEFAULT_LOCALE;

  const preferred = acceptLanguage
    .split(",")
    .map((entry) => {
      const [tag, ...parameters] = entry.trim().toLowerCase().split(";");
      const quality = parameters
        .map((parameter) => parameter.trim())
        .find((parameter) => parameter.startsWith("q="));
      return {
        language: tag.split("-")[0],
        quality: quality ? Number(quality.slice(2)) : 1,
      };
    })
    .filter(({ quality }) => quality > 0)
    .sort((first, second) => second.quality - first.quality)
    .find(({ language }) => hasLocale(language))?.language;

  return hasLocale(preferred) ? preferred : "en";
}
