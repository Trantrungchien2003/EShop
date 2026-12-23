import { ProductRowSkeleton } from "@/components/product-row";

export function HomeHeroSkeleton() {
  return (
    <section aria-busy="true" className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_260px]">
        <div className="hidden space-y-2 tile-3d p-3 lg:block">
          {Array.from({ length: 8 }, (_, index) => (
            <div
              key={index}
              className="h-9 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
            />
          ))}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div className="overflow-hidden tile-3d">
            <div className="flex gap-2 overflow-hidden border-b border-border p-2.5">
              {Array.from({ length: 4 }, (_, index) => (
                <div
                  key={index}
                  className="h-9 min-w-28 flex-1 animate-pulse rounded-lg bg-muted motion-reduce:animate-none"
                />
              ))}
            </div>
            <div className="h-[260px] animate-pulse bg-muted motion-reduce:animate-none" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse tile-3d bg-muted/50 motion-reduce:animate-none"
              />
            ))}
          </div>
        </div>

        <div className="hidden flex-col gap-3 xl:flex">
          <div className="h-36 animate-pulse tile-3d bg-muted/50 motion-reduce:animate-none" />
          <div className="flex-1 animate-pulse tile-3d bg-muted/50 motion-reduce:animate-none" />
        </div>
      </div>
    </section>
  );
}

export function HomeFeaturedSkeleton() {
  return (
    <section className="space-y-4 pt-10" aria-busy="true">
      <div className="h-8 w-44 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-10 w-32 shrink-0 animate-pulse rounded-xl bg-muted motion-reduce:animate-none"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]">
        <div className="hidden h-80 animate-pulse rounded-xl bg-muted motion-reduce:animate-none lg:block" />
        <ProductRowSkeleton count={4} />
      </div>
    </section>
  );
}

export function HomeCategorySectionsSkeleton() {
  return (
    <div className="space-y-10 pt-10" aria-busy="true">
      {Array.from({ length: 2 }, (_, sectionIndex) => (
        <section
          key={sectionIndex}
          className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)]"
        >
          <div className="hidden h-80 animate-pulse rounded-[18px] bg-muted motion-reduce:animate-none lg:block" />
          <div className="min-w-0 space-y-3">
            <div className="h-8 w-48 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 4 }, (_, chipIndex) => (
                <div
                  key={chipIndex}
                  className="h-8 w-20 shrink-0 animate-pulse rounded-full bg-muted motion-reduce:animate-none"
                />
              ))}
            </div>
            <ProductRowSkeleton count={4} />
          </div>
        </section>
      ))}
    </div>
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
