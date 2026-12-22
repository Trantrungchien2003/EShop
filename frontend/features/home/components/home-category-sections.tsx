import { ArrowRightIcon, PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import type { ProductCardLabels } from "@/components/product-card";
import { ProductCarousel } from "@/components/product-carousel";
import { getCategoryCutout } from "@/lib/catalog/category-visuals";
import { buildQuickFilterChips } from "@/lib/catalog/filter-links";
import { getMenuCategories } from "@/lib/catalog/get-categories";
import { getCatalogFilters } from "@/lib/catalog/get-catalog-data";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeCategoryProducts } from "../get-home-products";
import { formatProductCount } from "../home-helpers";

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
  const [categories, region] = await Promise.all([
    getMenuCategories(),
    getRegion(),
  ]);

  if (categories.length === 0) return null;

  const currency = getCurrency(region);

  const [productPages, filterFacets] = await Promise.all([
    Promise.all(
      categories.map((category) =>
        getHomeCategoryProducts(locale, category.id, currency),
      ),
    ),
    Promise.all(categories.map((category) => getCatalogFilters(category.id))),
  ]);

  const sections = categories
    .map((category, index) => ({
      category,
      page: productPages[index],
      facets: filterFacets[index],
    }))
    .filter((entry) => (entry.page?.items.length ?? 0) > 0);

  if (sections.length === 0) return null;

  return (
    <div id="categories" className="scroll-mt-6">
      {sections.map(({ category, page, facets }) => {
        const categoryName = category[locale].name;
        const categorySlug = category[locale].slug;
        const categoryHref = `/${locale}/categories/${categorySlug}`;
        const items = page?.items ?? [];
        const totalCount = page?.totalCount ?? items.length;
        const countText = formatProductCount(
          totalCount,
          labels.countSingular,
          labels.countPlural,
        );
        const quickFilters = facets
          ? buildQuickFilterChips(facets, categoryHref, 8)
          : [];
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
              <div className="hidden flex-col justify-between overflow-hidden rounded-[18px] border border-white bg-[radial-gradient(125%_90%_at_50%_14%,#ffffff_0%,#dff0ff_50%,#b9dcfb_100%)] p-5 shadow-[0_4px_0_var(--sky-edge),0_20px_32px_-22px_var(--sky-glow)] lg:flex">
                <div className="space-y-2" aria-hidden="true">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white text-primary shadow-[0_3px_0_var(--sky-edge)]">
                    <CategoryIcon
                      slug={category.en.slug || categorySlug}
                      className="size-5"
                    />
                  </span>
                  <p className="text-lg leading-snug font-extrabold tracking-[-0.015em] text-foreground">
                    {categoryName}
                  </p>
                  <p className="text-xs font-semibold text-[#2b4763]">
                    {countText}
                  </p>
                </div>

                <div
                  className="my-4 flex flex-col items-center justify-end"
                  aria-hidden="true"
                >
                  {cutout ? (
                    <div className="flex w-44 flex-col items-center">
                      <div className="relative z-10 -mb-2.5 h-36">
                        <Image
                          src={cutout.src}
                          alt=""
                          width={cutout.width}
                          height={cutout.height}
                          sizes="180px"
                          className="h-full w-auto object-contain drop-shadow-[0_16px_12px_rgb(11_37_69/0.26)]"
                        />
                      </div>
                      <div className="hero-pedestal max-w-36">
                        <span className="hero-pedestal-bottom" />
                        <span className="hero-pedestal-side" />
                        <span className="hero-pedestal-top" />
                      </div>
                    </div>
                  ) : fallbackImageUrl ? (
                    <div className="flex w-40 flex-col items-center">
                      <div className="relative z-10 -mb-2 aspect-square w-32 overflow-hidden rounded-2xl border border-white bg-white shadow-[0_4px_0_var(--sky-edge)]">
                        <Image
                          src={fallbackImageUrl}
                          alt=""
                          fill
                          sizes="140px"
                          className="object-contain p-2.5"
                        />
                      </div>
                      <div className="hero-pedestal max-w-32">
                        <span className="hero-pedestal-bottom" />
                        <span className="hero-pedestal-side" />
                        <span className="hero-pedestal-top" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex size-24 items-center justify-center rounded-2xl bg-white/70 text-muted-foreground">
                      <PackageIcon className="size-8 opacity-40" />
                    </div>
                  )}
                </div>

                <Link
                  href={categoryHref}
                  aria-label={seeAllAriaLabel}
                  className="inline-flex min-h-10 press-3d items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-[#1864ab] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  <span>{labels.seeAll}</span>
                  <ArrowRightIcon className="size-4" aria-hidden="true" />
                </Link>
              </div>

              {/* Right content column (slim header + quick filters + product carousel) */}
              <div className="flex min-w-0 flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-[linear-gradient(90deg,#f5faff_0%,#ffffff_55%,#e1effd_100%)] px-3.5 py-2.5 lg:rounded-none lg:border-0 lg:bg-none lg:p-0">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-b from-[#4dabf7] to-primary text-white shadow-[0_2px_0_var(--sky-deep)] lg:hidden"
                      aria-hidden="true"
                    >
                      <CategoryIcon
                        slug={category.en.slug || categorySlug}
                        className="size-4"
                      />
                    </span>
                    <svg
                      viewBox="0 0 20 20"
                      className="hidden size-5 shrink-0 lg:block"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path
                        d="M10 1 18.5 5.8v8.4L10 19 1.5 14.2V5.8Z"
                        fill="#a5d8ff"
                      />
                      <path
                        d="M10 1 18.5 5.8 10 10.6 1.5 5.8Z"
                        fill="#ffffff"
                        stroke="#74c0fc"
                        strokeWidth=".8"
                      />
                      <path d="M10 10.6V19l8.5-4.8V5.8Z" fill="#1c7ed6" />
                    </svg>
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
                    className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
                  >
                    <span>{labels.seeAll}</span>
                    <ArrowRightIcon className="size-4" aria-hidden="true" />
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
                          className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-white px-3 text-xs font-semibold whitespace-nowrap text-foreground shadow-[0_2px_0_var(--sky-edge)] transition-colors hover:border-[#9cc7f0] hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-8"
                        >
                          <span>{chip.value}</span>
                          <span className="text-[11px] font-medium text-muted-foreground">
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
