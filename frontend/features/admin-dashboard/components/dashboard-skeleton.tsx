/** Shown while the overview loads: the same grid, without numbers. */
export function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite" className="space-y-6">
      <p className="sr-only">Đang tải tổng quan…</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-32 rounded-xl border bg-card motion-safe:animate-pulse"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-80 rounded-xl border bg-card motion-safe:animate-pulse lg:col-span-2" />
        <div className="h-80 rounded-xl border bg-card motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
