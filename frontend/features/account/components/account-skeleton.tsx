/** Stands in for the account page while it loads and until the browser knows who is signed in. */
export function AccountSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-52 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-40 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
        <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none sm:h-10 sm:w-28" />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-3">
          <div className="h-6 w-40 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-28 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
          <div className="h-28 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
        </div>
        <div className="space-y-6">
          <div className="h-72 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-card motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
