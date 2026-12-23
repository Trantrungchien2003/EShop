export function WarrantyCheckSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-44 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="h-8 w-56 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="max-w-2xl space-y-4 rounded-xl border border-border bg-card p-5">
        <div className="h-4 w-80 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        <div className="h-11 w-40 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
      </div>
    </div>
  );
}
