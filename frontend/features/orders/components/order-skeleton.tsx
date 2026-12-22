export function OrderCompleteSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="h-8 w-64 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-10 w-52 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="h-48 animate-pulse rounded-xl border border-border bg-muted/40 motion-reduce:animate-none" />
        <div className="h-48 animate-pulse rounded-xl border border-border bg-muted/40 motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function OrderTrackingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-8 w-56 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-5">
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
          <div className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        </div>
        <div className="h-11 w-40 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function AccountOrderSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-56 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="space-y-2">
        <div className="h-8 w-64 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-4 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </div>
      <div className="h-36 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="h-48 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
        <div className="h-48 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function PaymentResultSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="mx-auto max-w-xl space-y-4 rounded-xl border border-border bg-card p-6 sm:p-8">
        <div className="mx-auto size-12 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
        <div className="mx-auto h-8 w-64 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="mx-auto h-4 w-80 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="mx-auto h-11 w-48 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}
