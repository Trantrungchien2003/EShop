import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { buildBrandSearchHref } from "@/lib/catalog/filter-links";
import { getCatalogFilters } from "@/lib/catalog/get-catalog-data";
import type { Locale } from "@/lib/i18n/locales";

import { formatProductCount } from "../home-helpers";
import { HomeSectionHeading } from "./home-section-heading";

type HomeBrandsProps = {
  locale: Locale;
  heading: string;
  countSingular: string;
  countPlural: string;
};

/** Brands strip backed by GET /api/products/filters; hides when no brands exist. */
export async function HomeBrands({
  locale,
  heading,
  countSingular,
  countPlural,
}: HomeBrandsProps) {
  const facets = await getCatalogFilters();
  const brands = facets.brands.filter((brand) => brand.count > 0);
  if (brands.length === 0) return null;

  return (
    <section aria-labelledby="home-brands-title" className="pt-10">
      <HomeSectionHeading id="home-brands-title" title={heading} />

      <ul className="flex flex-wrap gap-3 sm:gap-4">
        {brands.map((brand) => (
          <li key={brand.id}>
            <Link
              href={buildBrandSearchHref(locale, brand.id)}
              className="group inline-flex min-h-14 min-w-[200px] items-center justify-between gap-4 tile-3d px-4 py-3 transition-[border-color,box-shadow,translate] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/30 hover:shadow-[0_10px_22px_-12px_rgb(15_41_66/0.15)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:hover:border-primary-text/30 dark:hover:shadow-[0_10px_24px_-12px_rgb(215_0_24/0.3)]"
            >
              <span className="flex min-w-0 items-center gap-3">
                {brand.logoUrl ? (
                  <span className="relative h-10 w-24 shrink-0 overflow-hidden dark:rounded-lg dark:bg-image-well">
                    <Image
                      src={brand.logoUrl}
                      alt=""
                      fill
                      sizes="96px"
                      className="object-contain object-left dark:object-center dark:p-1"
                    />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-sm font-extrabold tracking-tight text-primary-text"
                  >
                    {brand.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate text-base font-extrabold tracking-tight text-foreground group-hover:text-primary-text">
                    {brand.name}
                  </span>
                  <span className="block text-xs font-medium text-muted-foreground">
                    {formatProductCount(
                      brand.count,
                      countSingular,
                      countPlural,
                    )}
                  </span>
                </span>
              </span>
              <ArrowRightIcon
                className="size-4 shrink-0 text-muted-foreground transition-[translate,color] duration-150 group-hover:translate-x-0.5 group-hover:text-primary-text motion-reduce:transition-none"
                aria-hidden="true"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
