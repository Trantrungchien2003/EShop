"use client";

import { cn } from "cn";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { Locale } from "@/lib/i18n/locales";

export type CategoryNavItem = {
  id: number;
  name: string;
  slug: string;
};

type CategoryNavProps = {
  categories: readonly CategoryNavItem[];
  locale: Locale;
  navLabel: string;
};

export function CategoryNav({
  categories,
  locale,
  navLabel,
}: CategoryNavProps) {
  const pathname = usePathname();

  if (categories.length === 0) return null;

  return (
    <nav
      aria-label={navLabel}
      className="min-w-0 [scrollbar-width:thin] overflow-x-auto py-1"
    >
      <ul className="flex items-center gap-1">
        {categories.map((category) => {
          const href = `/${locale}/categories/${category.slug}`;
          const isCurrent = pathname === href;
          return (
            <li key={category.id} className="shrink-0">
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-md px-3 text-sm whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8",
                  isCurrent
                    ? "bg-muted font-medium text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                {category.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
