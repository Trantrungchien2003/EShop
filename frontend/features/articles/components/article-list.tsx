import Image from "next/image";
import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import { toQueryString, type ArticleFilters } from "@/lib/articles/filters";
import type { ArticlePage } from "../types";
import { ArticleDeleteButton } from "./article-delete-button";
import { ArticlePublishAllButton } from "./article-publish-all-button";
import { ArticlePublishButton } from "./article-publish-button";

type ArticleListProps = {
  data: ArticlePage;
  filters: ArticleFilters;
  /** Hidden articles in all, not only those the filters show. */
  hiddenCount: number;
};
const ARTICLES_PATH = "/admin/articles";
const TABS = {
  kind: { "": "Tất cả loại", news: "Tin tức", guide: "Hướng dẫn mua hàng" },
  status: { "": "Tất cả trạng thái", published: "Đã đăng", hidden: "Đang ẩn" },
} as const;
export function ArticleList({ data, filters, hiddenCount }: ArticleListProps) {
  const pageCount =
    data.pageSize > 0 ? Math.ceil(data.totalCount / data.pageSize) : 0;
  const hasFilters = Boolean(filters.status || filters.kind);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold">Bài viết</h1>
        <div className="flex flex-wrap items-center gap-2">
          <ArticlePublishAllButton hiddenCount={hiddenCount} />
          <Link
            href={`${ARTICLES_PATH}/new`}
            className={cn(buttonVariants(), "min-h-11 sm:min-h-9")}
          >
            Tạo bài viết
          </Link>
        </div>
      </div>

      {(["kind", "status"] as const).map((key) => (
        <nav
          key={key}
          aria-label={key === "kind" ? "Loại bài viết" : "Trạng thái"}
          className="flex flex-wrap gap-2"
        >
          {Object.entries(TABS[key]).map(([value, label]) => {
            const selected = filters[key] === value;
            return (
              <Link
                key={value}
                href={
                  ARTICLES_PATH +
                  toQueryString({ ...filters, [key]: value, page: 1 })
                }
                aria-current={selected ? "page" : undefined}
                className={cn(
                  buttonVariants({
                    variant: selected ? "default" : "ghost",
                    size: "sm",
                  }),
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      ))}

      <p className="text-sm text-muted-foreground">
        {data.totalCount} bài viết
      </p>

      {data.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {hasFilters
            ? "Không tìm thấy bài viết phù hợp."
            : "Chưa có bài viết nào."}
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Ảnh</TableHead>
              <TableHead>Tiêu đề</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Ngày đăng</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Cập nhật</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">Thao tác</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  {item.coverImageUrl ? (
                    <Image
                      unoptimized
                      src={item.coverImageUrl}
                      width={112}
                      height={42}
                      alt=""
                      className="h-11 w-28 rounded object-cover"
                    />
                  ) : (
                    "Chưa có ảnh"
                  )}
                </TableCell>
                <TableCell className="max-w-xs font-semibold wrap-anywhere whitespace-normal">
                  {item.viTitle}
                </TableCell>
                <TableCell>{TABS.kind[item.kind]}</TableCell>
                <TableCell>
                  {item.publishedAt ? formatVietnamTime(item.publishedAt) : "—"}
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "rounded-full px-2 py-1 text-xs",
                      item.isPublished
                        ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
                        : "bg-muted",
                    )}
                  >
                    {TABS.status[item.isPublished ? "published" : "hidden"]}
                  </span>
                </TableCell>
                <TableCell>{formatVietnamTime(item.updatedAt)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-2">
                    <ArticlePublishButton
                      id={item.id}
                      title={item.viTitle}
                      isPublished={item.isPublished}
                    />
                    <Link
                      href={`${ARTICLES_PATH}/${item.id}`}
                      aria-label={`Sửa bài viết ${item.viTitle}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "sm" }),
                        "min-h-11 sm:min-h-8",
                      )}
                    >
                      Sửa
                    </Link>
                    <ArticleDeleteButton id={item.id} title={item.viTitle} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Pagination
        page={data.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${ARTICLES_PATH}${toQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
