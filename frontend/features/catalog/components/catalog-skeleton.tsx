export function CatalogResultsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        <div className="h-10 w-44 animate-pulse rounded-lg bg-muted sm:h-8" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start lg:gap-8">
        <div className="space-y-4">
          <div className="h-11 w-full animate-pulse rounded-xl bg-muted lg:h-64" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="aspect-square w-full animate-pulse bg-muted" />
              <div className="space-y-2 p-3 sm:p-4">
                <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CatalogPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-40 animate-pulse rounded bg-muted" />
      <div className="h-8 w-56 animate-pulse rounded bg-muted" />
      <CatalogResultsSkeleton />
    </div>
  );
}
