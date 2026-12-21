import { notFound } from "next/navigation";
import { lang } from "next/root-params";

import type vi from "./dictionaries/vi.json";
import { hasLocale, type Locale } from "./locales";

export type Dictionary = typeof vi;

// Typing every loader as Dictionary fails the build when a language misses a key.
const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  vi: () => import("./dictionaries/vi.json").then((module) => module.default),
  en: () => import("./dictionaries/en.json").then((module) => module.default),
};

export async function getLocale(): Promise<Locale> {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return locale;
}

export async function getDictionary(): Promise<Dictionary> {
  return dictionaries[await getLocale()]();
}
