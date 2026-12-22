import { ProductCardSkeleton } from "@/components/product-row";

/** Placeholder rendered while the customer session or saved products load. */
export function WishlistSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-56 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-52 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
        <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none sm:h-10 sm:w-36" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <ProductCardSkeleton key={index} />
        ))}
      </div>
    </div>
  );
}
