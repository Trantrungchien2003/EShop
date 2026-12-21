"use client";

import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { hasLocale, type Locale } from "@/lib/i18n/locales";

// Not in the dictionaries: this file runs in the browser, which would then load all texts of both languages.
const TEXTS: Record<
  Locale,
  { title: string; description: string; retry: string }
> = {
  vi: {
    title: "Không tải được trang",
    description: "Cửa hàng đang bận. Vui lòng thử lại sau ít phút.",
    retry: "Thử lại",
  },
  en: {
    title: "This page could not be loaded",
    description: "The shop is busy. Please try again in a few minutes.",
    retry: "Try again",
  },
};

/** Shown when the API does not answer, among others. */
export default function ShopError({ retry }: { retry: () => void }) {
  const language = usePathname().split("/")[1];
  const texts = TEXTS[hasLocale(language) ? language : "vi"];

  return (
    <section className="flex flex-col items-center gap-4 py-16 text-center">
      <h1 className="text-xl font-semibold">{texts.title}</h1>
      <p className="text-muted-foreground">{texts.description}</p>
      <Button onClick={retry}>{texts.retry}</Button>
    </section>
  );
}
