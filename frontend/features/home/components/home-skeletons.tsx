import {
  ProductCardSkeleton,
  ProductRowSkeleton,
} from "@/components/product-row";

import { HOME_ON_SALE_PAGE_SIZE } from "../home-helpers";

export function HomeSideBannerSkeleton() {
  return (
    <div
      className="min-h-[200px] animate-pulse rounded-[18px] bg-[#cfe6fb] motion-reduce:animate-none"
      aria-hidden="true"
    />
  );
}

export function HomeCategoriesSkeleton() {
  return (
    <section className="pt-10" aria-busy="true">
      <div className="mb-5 h-8 w-52 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-3 tile-3d p-2.5">
            <div className="size-16 shrink-0 animate-pulse rounded-xl bg-muted motion-reduce:animate-none sm:size-20" />
            <div className="h-4 flex-1 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
        ))}
      </div>
    </section>
  );
}

export function HomeOnSaleSkeleton() {
  return (
    <section
      className="mt-10 rounded-[20px] bg-primary/85 p-4 sm:p-6"
      aria-busy="true"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(240px,1fr)_auto]">
        <div className="space-y-4">
          <div className="h-8 w-40 animate-pulse rounded-lg bg-white/30 motion-reduce:animate-none" />
          <div className="h-4 w-4/5 animate-pulse rounded bg-white/25 motion-reduce:animate-none" />
          <div className="h-11 w-32 animate-pulse rounded-xl bg-white/30 motion-reduce:animate-none" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:auto-cols-[220px] lg:grid-flow-col lg:grid-cols-none">
          {Array.from({ length: HOME_ON_SALE_PAGE_SIZE }, (_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeCategoryRowsSkeleton() {
  return (
    <section className="space-y-4 pt-10" aria-busy="true">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      <div className="flex gap-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-10 w-32 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
          />
        ))}
      </div>
      <ProductRowSkeleton />
    </section>
  );
}

export function HomeConsultationFormSkeleton() {
  return (
    <div className="space-y-4 tile-3d p-5 sm:p-6" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
      <div className="h-24 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      <div className="h-10 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      <div className="h-11 w-48 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
    </div>
  );
}
