import { Suspense } from "react";
import type { Metadata } from "next";

import "@/app/globals.css";
import { CompareTray } from "@/components/compare-tray";
import { DemoNotice } from "@/components/demo-notice";
import { ChatWidgetLoader } from "@/features/chat/components/chat-widget-loader";
import { BackToTopButton } from "@/features/shop-layout/components/back-to-top-button";
import { FloatingContactButtons } from "@/features/shop-layout/components/floating-contact-buttons";
import { ShopFooter } from "@/features/shop-layout/components/shop-footer";
import { ShopHeader } from "@/features/shop-layout/components/shop-header";
import { isDemoMode } from "@/lib/demo-mode";
import { beVietnamPro } from "@/lib/fonts";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { LOCALES } from "@/lib/i18n/locales";
import { getSiteUrl } from "@/lib/site-url";
import { THEME_SCRIPT } from "@/lib/theme/theme-script";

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
  const [locale, { compare, contact, demo }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);

  return (
    // The theme script and browser extensions change <html> before React loads; this ignores only that tag.
    <html
      lang={locale}
      className={beVietnamPro.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="shop-theme flex min-h-dvh flex-col">
        {isDemoMode() && <DemoNotice text={demo.notice} />}
        <ShopHeader />
        <main className="shop-main w-full flex-1 py-6 sm:py-8">{children}</main>
        <ShopFooter />
        <Suspense fallback={null}>
          <CompareTray locale={locale} labels={compare.tray} />
        </Suspense>
        <aside
          aria-label={contact.regionLabel}
          className="pointer-events-none fixed right-4 bottom-4 z-30 flex flex-col items-end gap-2.5 sm:right-6 sm:bottom-6"
        >
          <BackToTopButton label={contact.backToTop} />
          <Suspense fallback={null}>
            <FloatingContactButtons />
          </Suspense>
          <Suspense fallback={null}>
            <ChatWidgetLoader />
          </Suspense>
        </aside>
      </body>
    </html>
  );
}
