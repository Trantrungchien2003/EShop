export function CheckoutPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-8 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />

      <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:items-start">
        <div className="space-y-6 rounded-xl border border-border bg-card p-5">
          <div className="h-6 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="space-y-4">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="space-y-2">
                <div className="h-4 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
              </div>
            ))}
          </div>
          <div className="h-12 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-card p-5">
          <div className="h-6 w-40 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="space-y-3">
            {Array.from({ length: 2 }, (_, index) => (
              <div key={index} className="flex gap-3">
                <div className="size-16 shrink-0 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                  <div className="h-4 w-1/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2 border-t border-border pt-3">
            <div className="h-4 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
            <div className="h-6 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
          </div>
        </div>
      </div>
    </div>
  );
}
