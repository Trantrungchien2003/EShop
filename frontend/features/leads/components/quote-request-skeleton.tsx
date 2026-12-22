export function QuoteRequestSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="max-w-2xl space-y-3">
        <div className="h-9 w-64 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-5 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
      </div>
      <div className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
          <div className="h-11 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        </div>
        <div className="h-24 w-full animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <div className="h-11 w-48 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}
