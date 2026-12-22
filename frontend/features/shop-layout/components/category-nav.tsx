"use client";

import { cn } from "cn";
import { Boxes } from "lucide-react";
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
  onSaleLabel: string;
  bundleLabel: string;
};

export function CategoryNav({
  categories,
  locale,
  navLabel,
  onSaleLabel,
  bundleLabel,
}: CategoryNavProps) {
  const pathname = usePathname();
  const onSaleHref = `/${locale}/on-sale`;
  const isOnSaleCurrent = pathname === onSaleHref;
  const bundleHref = `/${locale}/bundle-builder`;
  const isBundleCurrent = pathname === bundleHref;

  return (
    <nav
      aria-label={navLabel}
      className="min-w-0 [scrollbar-width:thin] overflow-x-auto py-1.5"
    >
      <ul className="flex items-center gap-1">
        <li className="shrink-0">
          <Link
            href={onSaleHref}
            aria-current={isOnSaleCurrent ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              isOnSaleCurrent
                ? "bg-destructive/10 text-destructive"
                : "text-destructive hover:bg-destructive/10",
            )}
          >
            {onSaleLabel}
          </Link>
        </li>
        <li className="shrink-0">
          <Link
            href={bundleHref}
            aria-current={isBundleCurrent ? "page" : undefined}
            className={cn(
              "inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              isBundleCurrent
                ? "bg-primary/10 text-primary"
                : "text-primary hover:bg-primary/10",
            )}
          >
            <Boxes className="size-4 shrink-0" aria-hidden="true" />
            {bundleLabel}
          </Link>
        </li>
        {categories.map((category) => {
          const href = `/${locale}/categories/${category.slug}`;
          const isCurrent = pathname === href;
          return (
            <li key={category.id} className="shrink-0">
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isCurrent
                    ? "bg-muted text-primary"
                    : "text-foreground/80 hover:bg-muted hover:text-primary",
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
