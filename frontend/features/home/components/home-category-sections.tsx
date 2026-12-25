import { ArrowRightIcon, PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import type { ProductCardLabels } from "@/components/product-card";
import { ProductCarousel } from "@/components/product-carousel";
import { getCategoryCutout } from "@/lib/catalog/category-visuals";
import { buildQuickFilterChips } from "@/lib/catalog/filter-links";
import { getCategoryRows } from "@/lib/catalog/get-catalog-data";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { formatProductCount } from "../home-helpers";
import {
  SEE_ALL_ARROW_CLASS,
  SEE_ALL_LINK_CLASS,
} from "./home-section-heading";

type HomeCategorySectionsProps = {
  locale: Locale;
  productLabels: ProductCardLabels;
  labels: {
    seeAll: string;
    seeAllCategory: string;
    countSingular: string;
    countPlural: string;
    carouselPrevious: string;
    carouselNext: string;
  };
};

/**
 * One section per non-empty category:
 * - Desktop (>= 1024px): tall promo panel on the left (cut-out or product photo on a pedestal)
 *   paired with title row, quick-filter chips and a 4-up scrollable product row on the right.
 * - Below 1024px: slim header above the quick-filter chips and 2-up/3-up scrollable product row.
 */
export async function HomeCategorySections({
  locale,
  productLabels,
  labels,
}: HomeCategorySectionsProps) {
  const region = await getRegion();
  const currency = getCurrency(region);
  const rows = await getCategoryRows(locale, currency);
  const sections = rows.filter(({ page }) => page.items.length > 0);

  if (sections.length === 0) return null;

  return (
    <div id="categories" className="scroll-mt-6">
      {sections.map(({ category, page, facets }) => {
        const categoryName = category[locale].name;
        const categorySlug = category[locale].slug;
        const categoryHref = `/${locale}/categories/${categorySlug}`;
        const { items, totalCount } = page;
        const countText = formatProductCount(
          totalCount,
          labels.countSingular,
          labels.countPlural,
        );
        const quickFilters = buildQuickFilterChips(facets, categoryHref, 8);
        const cutout = getCategoryCutout([
          category.en.slug,
          category.vi.slug,
          categorySlug,
        ]);
        const fallbackImageUrl = items[0]?.imageUrl ?? null;
        const headingId = `home-category-${category.id}-title`;
        const seeAllAriaLabel = formatTemplate(labels.seeAllCategory, {
          name: categoryName,
        });

        return (
          <section
            key={category.id}
            aria-labelledby={headingId}
            className="pt-10"
          >
            <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-stretch xl:grid-cols-[260px_minmax(0,1fr)]">
              {/* Tall left promo panel on desktop (>= 1024px) */}
              <div className="hidden flex-col justify-between overflow-hidden rounded-xl border border-t-3 border-border border-t-primary bg-[linear-gradient(180deg,var(--accent)_0%,var(--card)_45%,var(--muted)_100%)] p-5 shadow-xs lg:flex">
                <div className="space-y-2" aria-hidden="true">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent text-primary-text">
                    <CategoryIcon
                      slug={category.en.slug || categorySlug}
                      className="size-5"
                    />
                  </span>
                  <p className="text-lg leading-snug font-extrabold tracking-[-0.015em] text-foreground">
                    {categoryName}
                  </p>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {countText}
                  </p>
                </div>

                <div
                  className="my-4 flex flex-col items-center justify-center"
                  aria-hidden="true"
                >
                  {cutout ? (
                    <div className="relative flex h-40 w-44 items-center justify-center dark:rounded-2xl dark:bg-image-well dark:p-2">
                      <Image
                        src={cutout.src}
                        alt=""
                        width={cutout.width}
                        height={cutout.height}
                        sizes="180px"
                        className="h-full w-auto object-contain drop-shadow-[0_12px_10px_rgb(0_0_0/0.14)]"
                      />
                    </div>
                  ) : fallbackImageUrl ? (
                    <div className="stay-light relative aspect-square w-36 overflow-hidden rounded-xl border border-border bg-image-well shadow-xs">
                      <Image
                        src={fallbackImageUrl}
                        alt=""
                        fill
                        sizes="140px"
                        className="object-contain p-2.5"
                      />
                    </div>
                  ) : (
                    <div className="flex size-24 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                      <PackageIcon className="size-8 opacity-40" />
                    </div>
                  )}
                </div>

                <Link
                  href={categoryHref}
                  aria-label={seeAllAriaLabel}
                  className="group button-sheen inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <span>{labels.seeAll}</span>
                  <ArrowRightIcon
                    className={SEE_ALL_ARROW_CLASS}
                    aria-hidden="true"
                  />
                </Link>
              </div>

              {/* Right content column (slim header + quick filters + product carousel) */}
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3.5 py-2.5 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white lg:hidden"
                      aria-hidden="true"
                    >
                      <CategoryIcon
                        slug={category.en.slug || categorySlug}
                        className="size-4"
                      />
                    </span>
                    <span
                      className="hidden h-6 w-1 shrink-0 rounded-full bg-primary lg:block"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h2
                        id={headingId}
                        className="truncate text-lg font-extrabold tracking-[-0.015em] text-foreground sm:text-xl lg:text-2xl"
                      >
                        {categoryName}
                      </h2>
                      <p className="text-xs font-medium text-muted-foreground lg:hidden">
                        {countText}
                      </p>
                    </div>
                  </div>

                  <Link
                    href={categoryHref}
                    aria-label={seeAllAriaLabel}
                    className={SEE_ALL_LINK_CLASS}
                  >
                    <span>{labels.seeAll}</span>
                    <ArrowRightIcon
                      className={SEE_ALL_ARROW_CLASS}
                      aria-hidden="true"
                    />
                  </Link>
                </div>

                {quickFilters.length > 0 && (
                  <ul className="flex [scrollbar-width:none] gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
                    {quickFilters.map((chip) => (
                      <li
                        key={`${chip.param}-${chip.value}`}
                        className="shrink-0"
                      >
                        <Link
                          href={chip.href}
                          className="group inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-semibold whitespace-nowrap text-foreground shadow-2xs transition-[border-color,background-color,color,translate] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/40 hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:border-primary/60 active:bg-primary/15 active:text-primary-hover-text motion-safe:active:translate-y-px motion-reduce:transition-none sm:min-h-8 dark:hover:border-primary-text/45 dark:active:bg-primary/25"
                        >
                          <span>{chip.value}</span>
                          <span className="text-[11px] font-medium text-muted-foreground transition-colors group-hover:text-primary-text motion-reduce:transition-none">
                            ({chip.count})
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}

                <ProductCarousel
                  products={items}
                  locale={locale}
                  currency={currency}
                  labels={productLabels}
                  prevLabel={labels.carouselPrevious}
                  nextLabel={labels.carouselNext}
                  headingLevel="h3"
                  desktopVisible={4}
                />
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
