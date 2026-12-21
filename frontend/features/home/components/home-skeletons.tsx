import { cn } from "cn";

import {
  getCategoryRowItemVisibility,
  HOME_CATEGORY_PAGE_SIZE,
  HOME_ON_SALE_PAGE_SIZE,
} from "../home-helpers";

function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="aspect-square w-full animate-pulse bg-muted motion-reduce:animate-none" />
      <div className="space-y-2 p-3 sm:p-4">
        <div className="h-4 w-4/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function HomeCategoriesSkeleton() {
  return (
    <section className="py-10 sm:py-12" aria-busy="true">
      <div className="mb-6 h-8 w-52 animate-pulse rounded bg-muted motion-reduce:animate-none" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => {
          const isOddLastTile = index === 4;
          return (
            <div
              key={index}
              className={cn(
                "flex overflow-hidden rounded-xl border border-border bg-card",
                isOddLastTile
                  ? "col-span-2 flex-row items-center sm:col-span-1 sm:flex-col sm:items-stretch"
                  : "flex-col",
              )}
            >
              <div
                className={cn(
                  "aspect-square animate-pulse bg-muted motion-reduce:animate-none",
                  isOddLastTile ? "w-28 shrink-0 sm:w-full" : "w-full",
                )}
              />
              <div className="flex-1 space-y-2 p-3 sm:p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-3.5 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function HomeOnSaleSkeleton() {
  return (
    <section
      data-full-bleed
      className="border-y border-red-200/70 bg-red-50/70"
      aria-busy="true"
    >
      <div className="page-width py-12 sm:py-16">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8 xl:grid-cols-[280px_1fr]">
          <div className="space-y-4">
            <div className="h-8 w-40 animate-pulse rounded bg-red-200/70 motion-reduce:animate-none" />
            <div className="h-4 w-full animate-pulse rounded bg-red-200/60 motion-reduce:animate-none" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-red-200/60 motion-reduce:animate-none" />
            <div className="h-10 w-32 animate-pulse rounded-lg bg-red-200/70 motion-reduce:animate-none" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
            {Array.from({ length: HOME_ON_SALE_PAGE_SIZE }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeCategoryRowsSkeleton() {
  return (
    <div className="space-y-12 py-10 sm:space-y-14 sm:py-12" aria-busy="true">
      {Array.from({ length: 2 }, (_, rowIndex) => (
        <section key={rowIndex} className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div className="h-7 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-5 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: HOME_CATEGORY_PAGE_SIZE }, (_, itemIndex) => (
              <div
                key={itemIndex}
                className={getCategoryRowItemVisibility(itemIndex)}
              >
                <ProductCardSkeleton />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
