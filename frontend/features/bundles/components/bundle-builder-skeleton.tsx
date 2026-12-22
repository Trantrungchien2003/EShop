export function BundleBuilderSkeleton() {
  return (
    <div
      className="flex flex-col gap-8 lg:flex-row lg:items-start"
      aria-busy="true"
    >
      <div className="min-w-0 flex-1 space-y-8">
        {Array.from({ length: 3 }, (_, sectionIndex) => (
          <div key={sectionIndex} className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="size-7 shrink-0 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
              <div className="h-6 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, tileIndex) => (
                <div
                  key={tileIndex}
                  className="space-y-3 rounded-xl border border-border bg-card p-3.5"
                >
                  <div className="flex items-start gap-3">
                    <div className="size-16 shrink-0 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="h-4 w-5/6 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                      <div className="h-4 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                      <div className="h-5 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                    </div>
                  </div>
                  <div className="h-10 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="w-full shrink-0 space-y-4 rounded-xl border border-border bg-card p-5 lg:w-[22rem]">
        <div className="flex items-baseline justify-between gap-2">
          <div className="h-6 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-16 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
        <div className="space-y-2.5">
          <div className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-6 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
        <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function BundleBuilderPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="max-w-2xl space-y-3">
        <div className="h-9 w-64 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-5 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </div>
      <BundleBuilderSkeleton />
    </div>
  );
}
