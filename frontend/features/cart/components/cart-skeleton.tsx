export function CartPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-40 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-8 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />

      <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-4">
          {Array.from({ length: 2 }, (_, index) => (
            <div
              key={index}
              className="flex gap-4 rounded-xl border border-border bg-card p-4"
            >
              <div className="size-20 shrink-0 animate-pulse rounded-lg bg-muted motion-reduce:animate-none sm:size-24" />
              <div className="min-w-0 flex-1 space-y-3">
                <div className="h-5 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-4 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="h-10 w-32 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
                  <div className="h-5 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="h-6 w-40 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="space-y-2.5">
            <div className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-6 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
          <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
