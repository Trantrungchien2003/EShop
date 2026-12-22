type AuthCardSkeletonProps = {
  /** Whether the page shows the sign-in and register tabs. */
  tabs?: boolean;
  /** How many field rows the form has, its button included. */
  rows: number;
};

/** Stands in for an `AuthCard` page while it loads. */
export function AuthCardSkeleton({
  tabs = false,
  rows,
}: AuthCardSkeletonProps) {
  return (
    <div className="mx-auto w-full max-w-md space-y-6 py-2" aria-busy="true">
      <div className="h-4 w-36 animate-pulse rounded bg-muted motion-reduce:animate-none" />
      <div className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">
        {tabs && (
          <div className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        )}
        <div className="space-y-2">
          <div className="h-8 w-48 animate-pulse rounded bg-muted motion-reduce:animate-none" />
          <div className="h-4 w-64 max-w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
        </div>
        <div className="space-y-4">
          {Array.from({ length: rows }, (_, index) => (
            <div
              key={index}
              className="h-11 animate-pulse rounded-lg bg-muted motion-reduce:animate-none"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
