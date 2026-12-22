import { cn } from "cn";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";

export type PaginationLabels = {
  navigation: string;
  previous: string;
  next: string;
  page: string;
};

const DEFAULT_LABELS: PaginationLabels = {
  navigation: "Phân trang",
  previous: "Trang trước",
  next: "Trang sau",
  page: "Trang",
};

type PaginationProps = {
  page: number;
  pageCount: number;
  getHref: (page: number) => string;
  labels?: PaginationLabels;
};

export function Pagination({
  page,
  pageCount,
  getHref,
  labels = DEFAULT_LABELS,
}: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label={labels.navigation}
      className="flex items-center justify-between gap-4"
    >
      {page <= 1 ? (
        <Button
          variant="outline"
          size="sm"
          disabled
          className="min-h-10 sm:min-h-7"
        >
          {labels.previous}
        </Button>
      ) : (
        <Link
          href={getHref(page - 1)}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "min-h-10 sm:min-h-7",
          )}
        >
          {labels.previous}
        </Link>
      )}

      <span className="text-sm text-muted-foreground">
        {labels.page} {page} / {pageCount}
      </span>

      {page >= pageCount ? (
        <Button
          variant="outline"
          size="sm"
          disabled
          className="min-h-10 sm:min-h-7"
        >
          {labels.next}
        </Button>
      ) : (
        <Link
          href={getHref(page + 1)}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "min-h-10 sm:min-h-7",
          )}
        >
          {labels.next}
        </Link>
      )}
    </nav>
  );
}
