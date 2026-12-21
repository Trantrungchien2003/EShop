import { cn } from "cn";
import { PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { getMenuCategories } from "@/lib/catalog/get-categories";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeCategoryProducts } from "../get-home-products";
import { formatProductCount } from "../home-helpers";

type HomeCategoriesProps = {
  locale: Locale;
  heading: string;
  countSingular: string;
  countPlural: string;
};

export async function HomeCategories({
  locale,
  heading,
  countSingular,
  countPlural,
}: HomeCategoriesProps) {
  const [categories, region] = await Promise.all([
    getMenuCategories(),
    getRegion(),
  ]);

  if (categories.length === 0) return null;

  const currency = getCurrency(region);
  const pages = await Promise.all(
    categories.map((category) =>
      getHomeCategoryProducts(locale, category.id, currency),
    ),
  );

  return (
    <section id="categories" className="scroll-mt-8 py-10 sm:py-12">
      <h2 className="mb-6 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        {heading}
      </h2>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {categories.map((category, index) => {
          const page = pages[index];
          const firstImageUrl = page?.items[0]?.imageUrl ?? null;
          const totalCount = page?.totalCount ?? 0;
          const isOddLastTile =
            categories.length % 2 === 1 && index === categories.length - 1;

          return (
            <li
              key={category.id}
              className={cn(isOddLastTile && "col-span-2 sm:col-span-1")}
            >
              <article
                className={cn(
                  "group relative flex h-full overflow-hidden rounded-xl border border-border bg-card transition-shadow focus-within:ring-2 focus-within:ring-ring hover:shadow-md motion-reduce:transition-none",
                  isOddLastTile
                    ? "flex-row items-center sm:flex-col sm:items-stretch"
                    : "flex-col",
                )}
              >
                <div
                  className={cn(
                    "relative aspect-square overflow-hidden bg-white",
                    isOddLastTile
                      ? "w-28 shrink-0 border-r border-border sm:w-full sm:border-r-0 sm:border-b"
                      : "w-full border-b border-border",
                  )}
                >
                  {firstImageUrl ? (
                    <Image
                      src={firstImageUrl}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
                      className="object-contain p-3 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div
                      className="flex size-full items-center justify-center bg-muted/60 text-muted-foreground"
                      aria-hidden="true"
                    >
                      <PackageIcon className="size-10 opacity-40" />
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-center gap-1 p-3 sm:p-4">
                  <h3 className="text-sm font-semibold text-card-foreground sm:text-base">
                    <Link
                      href={`/${locale}/categories/${category[locale].slug}`}
                      className="after:absolute after:inset-0 focus-visible:outline-none"
                    >
                      {category[locale].name}
                    </Link>
                  </h3>
                  {totalCount > 0 && (
                    <p className="text-xs text-muted-foreground sm:text-sm">
                      {formatProductCount(
                        totalCount,
                        countSingular,
                        countPlural,
                      )}
                    </p>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
