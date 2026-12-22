import { Suspense } from "react";
import type { Metadata } from "next";

import "@/app/globals.css";
import { FloatingContactButtons } from "@/features/shop-layout/components/floating-contact-buttons";
import { ShopFooter } from "@/features/shop-layout/components/shop-footer";
import { ShopHeader } from "@/features/shop-layout/components/shop-header";
import { beVietnamPro } from "@/lib/fonts";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { LOCALES } from "@/lib/i18n/locales";
import { getSiteUrl } from "@/lib/site-url";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getDictionary();
  return {
    metadataBase: new URL(getSiteUrl()),
    title: { default: site.name, template: `%s | ${site.name}` },
    description: site.description,
  };
}

export default async function ShopLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();

  return (
    // Browser extensions change <html> before React loads; this ignores only that tag.
    <html
      lang={locale}
      className={beVietnamPro.variable}
      suppressHydrationWarning
    >
      <body className="shop-theme flex min-h-dvh flex-col">
        <ShopHeader />
        <main className="shop-main w-full flex-1 py-8">{children}</main>
        <ShopFooter />
        <Suspense fallback={null}>
          <FloatingContactButtons />
        </Suspense>
      </body>
    </html>
  );
}
