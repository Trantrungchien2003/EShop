import { PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { TiltCard } from "@/components/tilt-card";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeCategoryProducts } from "../get-home-products";
import { formatProductCount } from "../home-helpers";
import { HomeSectionHeading } from "./home-section-heading";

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
    <section
      id="categories"
      aria-labelledby="home-categories-title"
      className="scroll-mt-6 pt-10"
    >
      <HomeSectionHeading id="home-categories-title" title={heading} />

      <ul className="-mx-4 flex snap-x snap-mandatory [scrollbar-width:none] gap-3 overflow-x-auto px-4 pt-1 pb-3 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pt-0 sm:pb-0 lg:grid-cols-5">
        {categories.map((category, index) => {
          const page = pages[index];
          const firstImageUrl = page?.items[0]?.imageUrl ?? null;
          const totalCount = page?.totalCount ?? 0;

          return (
            <li
              key={category.id}
              className="w-[70%] shrink-0 snap-start sm:w-auto"
            >
              <TiltCard className="h-full rounded-[14px]" maxTilt={9}>
                <article className="group relative flex h-full items-center gap-3 tile-3d p-2.5 pr-3 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background">
                  <div className="relative aspect-square w-16 shrink-0 overflow-hidden rounded-xl bg-linear-to-b from-white to-[#dcedfd] sm:w-20">
                    {firstImageUrl ? (
                      <div data-depth className="absolute inset-0 [--depth:40]">
                        <Image
                          src={firstImageUrl}
                          alt=""
                          fill
                          sizes="80px"
                          className="object-contain p-1.5"
                        />
                      </div>
                    ) : (
                      <div
                        className="flex size-full items-center justify-center text-muted-foreground"
                        aria-hidden="true"
                      >
                        <PackageIcon className="size-7 opacity-40" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-sm leading-snug font-bold text-card-foreground sm:text-[15px]">
                      <Link
                        href={`/${locale}/categories/${category[locale].slug}`}
                        className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none"
                      >
                        {category[locale].name}
                      </Link>
                    </h3>
                    {totalCount > 0 && (
                      <p className="text-xs text-muted-foreground sm:text-[13px]">
                        {formatProductCount(
                          totalCount,
                          countSingular,
                          countPlural,
                        )}
                      </p>
                    )}
                  </div>
                </article>
              </TiltCard>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
