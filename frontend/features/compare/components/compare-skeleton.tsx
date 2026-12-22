export function ComparePageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="h-4 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="h-8 w-56 animate-pulse rounded bg-muted motion-reduce:animate-none" />
        <div className="h-10 w-52 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
      </div>

      <div className="overflow-hidden tile-3d">
        <div className="grid grid-cols-2 gap-4 border-b border-border p-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div
              key={index}
              className={
                index >= 2
                  ? index === 2
                    ? "hidden space-y-3 sm:block"
                    : "hidden space-y-3 lg:block"
                  : "space-y-3"
              }
            >
              <div className="aspect-square w-full max-w-36 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-4/5 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-5 w-1/2 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
            </div>
          ))}
        </div>

        <div className="divide-y divide-border">
          {Array.from({ length: 5 }, (_, rowIndex) => (
            <div
              key={rowIndex}
              className="grid grid-cols-2 gap-4 px-4 py-3.5 sm:grid-cols-3 lg:grid-cols-4"
            >
              <div className="h-4 w-24 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="h-4 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none" />
              <div className="hidden h-4 w-28 animate-pulse rounded bg-muted motion-reduce:animate-none sm:block" />
              <div className="hidden h-4 w-32 animate-pulse rounded bg-muted motion-reduce:animate-none lg:block" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
