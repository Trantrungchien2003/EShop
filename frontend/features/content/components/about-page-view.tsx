import { Suspense } from "react";
import { cn } from "cn";
import Link from "next/link";

import { CatalogCategoryLinks } from "@/components/catalog-category-links";
import { buttonVariants } from "@/components/ui/button";
import type { Locale } from "@/lib/i18n/locales";

import type { AboutPageContent } from "../types";
import { ContentBreadcrumb } from "./content-breadcrumb";

type AboutPageViewProps = {
  locale: Locale;
  content: AboutPageContent;
  breadcrumbNavLabel: string;
  homeLabel: string;
};

export function AboutPageView({
  locale,
  content,
  breadcrumbNavLabel,
  homeLabel,
}: AboutPageViewProps) {
  return (
    <div className="space-y-6">
      <ContentBreadcrumb
        locale={locale}
        navLabel={breadcrumbNavLabel}
        homeLabel={homeLabel}
        currentLabel={content.breadcrumb}
      />

      <div className="max-w-prose space-y-8">
        <header className="space-y-3">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {content.title}
          </h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {content.intro}
          </p>
        </header>

        <div className="space-y-7">
          {content.sections.map((section) => (
            <section key={section.heading} className="space-y-3">
              <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                {section.heading}
              </h2>
              {section.paragraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="text-sm leading-relaxed text-foreground/90 sm:text-base"
                >
                  {paragraph}
                </p>
              ))}
              {section.items && section.items.length > 0 && (
                <ul className="space-y-2 pl-5 text-sm leading-relaxed text-foreground/90 sm:text-base">
                  {section.items.map((item) => (
                    <li key={item} className="list-disc">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
            {content.categoriesHeading}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {content.categoriesDescription}
          </p>
          <Suspense fallback={null}>
            <CatalogCategoryLinks
              locale={locale}
              label={content.categoriesNavLabel}
            />
          </Suspense>
        </section>

        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              {content.contactHeading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {content.contactDescription}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/${locale}/contact`}
              className={cn(
                buttonVariants({ size: "lg" }),
                "min-h-11 px-5 text-sm font-semibold sm:text-base",
              )}
            >
              {content.contactLinkLabel}
            </Link>
            <Link
              href={`/${locale}/quote-request`}
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "min-h-11 px-5 text-sm font-semibold sm:text-base",
              )}
            >
              {content.quoteLinkLabel}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
