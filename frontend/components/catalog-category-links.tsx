import Link from "next/link";

import { getMenuCategories } from "@/lib/catalog/get-categories";
import type { Locale } from "@/lib/i18n/locales";

type CatalogCategoryLinksProps = {
  locale: Locale;
  label: string;
  centered?: boolean;
};

export async function CatalogCategoryLinks({
  locale,
  label,
  centered = false,
}: CatalogCategoryLinksProps) {
  const categories = await getMenuCategories();
  if (categories.length === 0) return null;

  return (
    <nav aria-label={label} className="pt-2">
      <ul
        className={
          centered
            ? "flex flex-wrap justify-center gap-2"
            : "flex flex-wrap gap-2"
        }
      >
        {categories.map((category) => (
          <li key={category.id}>
            <Link
              href={`/${locale}/categories/${category[locale].slug}`}
              className="inline-flex min-h-10 items-center rounded-lg border border-border px-4 text-sm font-medium transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {category[locale].name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
