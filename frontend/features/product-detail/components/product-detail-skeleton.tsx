export function ProductDetailSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="h-4 w-64 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />

      <div className="grid gap-8 lg:grid-cols-2 lg:items-start lg:gap-12">
        <div className="space-y-3">
          <div className="aspect-square w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="size-14 animate-pulse rounded-lg bg-muted motion-reduce:animate-none sm:size-16"
              />
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="space-y-2">
            <div className="h-8 w-5/6 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-4 w-52 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
          <div className="h-10 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="flex gap-4">
            <div className="h-5 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-5 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            <div className="h-10 w-36 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
            <div className="h-11 w-48 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-border pt-8">
        <div className="h-6 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-full max-w-2xl animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-4/5 max-w-xl animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}
