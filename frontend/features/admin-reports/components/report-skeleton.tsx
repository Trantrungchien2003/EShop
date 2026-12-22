import { Card, CardContent, CardHeader } from "@/components/ui/card";

function SkeletonBar({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-muted motion-reduce:animate-none ${className}`}
    />
  );
}

export function ReportSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải báo cáo"
      className="min-w-0 space-y-6"
    >
      <span className="sr-only">Đang tải báo cáo…</span>

      <div className="space-y-2">
        <SkeletonBar className="h-7 w-32" />
        <SkeletonBar className="h-4 w-56" />
      </div>

      <div className="flex flex-wrap gap-2 overflow-hidden">
        <SkeletonBar className="h-11 w-24 sm:h-8" />
        <SkeletonBar className="h-11 w-28 sm:h-8" />
        <SkeletonBar className="h-11 w-24 sm:h-8" />
        <SkeletonBar className="h-11 w-28 sm:h-8" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[0, 1].map((key) => (
          <Card key={key} className="min-w-0">
            <CardHeader>
              <SkeletonBar className="h-5 w-32" />
            </CardHeader>
            <CardContent className="space-y-3">
              <SkeletonBar className="h-9 w-44" />
              <SkeletonBar className="h-4 w-64 max-w-full" />
              <div className="space-y-2 border-t border-border pt-3">
                <SkeletonBar className="h-4 w-48 max-w-full" />
                <SkeletonBar className="h-4 w-36 max-w-full" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[0, 1].map((key) => (
          <Card key={key} className="min-w-0">
            <CardHeader>
              <SkeletonBar className="h-5 w-44" />
            </CardHeader>
            <CardContent className="space-y-3">
              <SkeletonBar className="h-7 w-28" />
              <SkeletonBar className="h-4 w-full" />
              <SkeletonBar className="h-4 w-full" />
              <SkeletonBar className="h-4 w-3/4" />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="min-w-0">
        <CardHeader>
          <SkeletonBar className="h-5 w-40" />
        </CardHeader>
        <CardContent>
          <SkeletonBar className="h-[200px] w-full" />
        </CardContent>
      </Card>
    </div>
  );
}
