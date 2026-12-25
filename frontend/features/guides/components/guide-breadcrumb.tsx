import Link from "next/link";

import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:min-h-0";

export async function GuideBreadcrumb({ title }: { title?: string }) {
  const [locale, { catalog, guides }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);
  return (
    <nav aria-label={catalog.breadcrumb}>
      <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
        <li>
          <Link href={`/${locale}`} className={LINK_CLASS}>
            {catalog.home}
          </Link>
        </li>
        <li aria-hidden="true">/</li>
        {title && (
          <>
            <li>
              <Link href={`/${locale}/guides`} className={LINK_CLASS}>
                {guides.breadcrumb}
              </Link>
            </li>
            <li aria-hidden="true">/</li>
          </>
        )}
        <li aria-current="page" className="font-medium text-foreground">
          {title ?? guides.breadcrumb}
        </li>
      </ol>
    </nav>
  );
}
