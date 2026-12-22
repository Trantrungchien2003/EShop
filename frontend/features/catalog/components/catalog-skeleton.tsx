import { ProductCardSkeleton } from "@/components/product-row";

export function CatalogResultsSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <div className="flex flex-wrap items-center justify-between gap-3 tile-3d px-4 py-2.5">
        <div className="h-5 w-28 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-10 w-44 animate-pulse rounded-lg bg-muted motion-reduce:animate-none sm:h-8" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:items-start lg:gap-6 xl:grid-cols-[260px_1fr]">
        <div className="space-y-4">
          <div className="hidden h-72 animate-pulse tile-3d bg-muted/50 motion-reduce:animate-none lg:block" />
          <div className="h-11 w-full animate-pulse tile-3d bg-muted/50 motion-reduce:animate-none lg:h-64" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <ProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function CatalogPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-40 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-8 w-56 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <CatalogResultsSkeleton />
    </div>
  );
}
