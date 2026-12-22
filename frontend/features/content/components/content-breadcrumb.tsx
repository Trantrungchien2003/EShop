import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

type ContentBreadcrumbProps = {
  locale: Locale;
  navLabel: string;
  homeLabel: string;
  currentLabel: string;
};

export function ContentBreadcrumb({
  locale,
  navLabel,
  homeLabel,
  currentLabel,
}: ContentBreadcrumbProps) {
  return (
    <nav aria-label={navLabel}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          <Link
            href={`/${locale}`}
            className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
          >
            {homeLabel}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        <li aria-current="page" className="font-medium text-foreground">
          {currentLabel}
        </li>
      </ol>
    </nav>
  );
}
