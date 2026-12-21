import Link from "next/link";

import { Button } from "@/components/ui/button";

type PaginationProps = {
  page: number;
  pageCount: number;
  getHref: (page: number) => string;
};

export function Pagination({ page, pageCount, getHref }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Phân trang"
      className="flex items-center justify-between gap-4"
    >
      {page <= 1 ? (
        <Button variant="outline" size="sm" disabled>
          Trang trước
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href={getHref(page - 1)} />}
        >
          Trang trước
        </Button>
      )}

      <span className="text-sm text-muted-foreground">
        Trang {page} / {pageCount}
      </span>

      {page >= pageCount ? (
        <Button variant="outline" size="sm" disabled>
          Trang sau
        </Button>
      ) : (
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<Link href={getHref(page + 1)} />}
        >
          Trang sau
        </Button>
      )}
    </nav>
  );
}
