"use client";

import { cn } from "cn";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";

import {
  getSwitchLanguageHref,
  type CategorySlugPair,
} from "../switch-language-href";

type LanguageSwitcherProps = {
  locale: Locale;
  label: string;
  categories: readonly CategorySlugPair[];
};

export function LanguageSwitcher({
  locale,
  label,
  categories,
}: LanguageSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const otherLocale: Locale = locale === "vi" ? "en" : "vi";
  const href = getSwitchLanguageHref(
    pathname,
    searchParams.toString(),
    locale,
    categories,
  );

  return (
    <Link
      href={href}
      hrefLang={otherLocale}
      aria-label={`${otherLocale.toUpperCase()} – ${label}`}
      className={cn(
        buttonVariants({ variant: "ghost" }),
        "min-h-11 min-w-11 font-semibold text-white hover:bg-white/15 hover:text-white focus-visible:ring-white/75 sm:min-h-10 sm:min-w-10",
      )}
    >
      {otherLocale.toUpperCase()}
    </Link>
  );
}
