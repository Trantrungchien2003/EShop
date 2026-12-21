import type { Metadata } from "next";
import Link from "next/link";

import "@/app/globals.css";
import { Button } from "@/components/ui/button";
import { inter } from "@/lib/fonts";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { LOCALES } from "@/lib/i18n/locales";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getDictionary();
  return {
    title: { default: site.name, template: `%s | ${site.name}` },
    description: site.description,
  };
}

export default async function ShopLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const { site } = await getDictionary();
  const otherLocale = locale === "vi" ? "en" : "vi";

  return (
    // Browser extensions change <html> before React loads; this ignores only that tag.
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <body className="flex min-h-dvh flex-col">
        <header className="border-b">
          <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4">
            <Link href={`/${locale}`} className="text-lg font-semibold">
              {site.name}
            </Link>
            <Button
              variant="ghost"
              nativeButton={false}
              render={
                <Link
                  href={`/${otherLocale}`}
                  hrefLang={otherLocale}
                  aria-label={site.switchLanguage}
                />
              }
            >
              {otherLocale.toUpperCase()}
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
