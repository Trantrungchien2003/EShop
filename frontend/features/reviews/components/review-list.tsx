import Form from "next/form";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import { formatVietnamTime } from "@/lib/vietnam-time";
import {
  REVIEWS_PATH,
  toQueryString,
  type ReviewFilters,
} from "../review-filters";
import type { ReviewPage } from "../types";
import { ReviewAction } from "./review-action";

export function ReviewList({
  data,
  filters,
}: {
  data: ReviewPage;
  filters: ReviewFilters;
}) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Đánh giá</h1>
      <Form
        key={toQueryString(filters)}
        action={REVIEWS_PATH}
        className="flex flex-wrap gap-3"
      >
        <Input
          name="search"
          className="max-w-sm"
          defaultValue={filters.search}
          maxLength={100}
          placeholder="Sản phẩm hoặc khách hàng"
          aria-label="Tìm sản phẩm hoặc khách hàng"
        />
        <select
          className="rounded-md border px-3 text-sm"
          name="status"
          aria-label="Trạng thái"
          defaultValue={filters.status}
        >
          <option value="">Mọi trạng thái</option>
          <option value="visible">Đang hiện</option>
          <option value="hidden">Đã ẩn</option>
        </select>
        <select
          className="rounded-md border px-3 text-sm"
          name="rating"
          aria-label="Số sao"
          defaultValue={filters.rating}
        >
          <option value="">Mọi mức sao</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} sao
            </option>
          ))}
        </select>
        <Button type="submit">Lọc</Button>
      </Form>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {[
                "Sản phẩm",
                "Khách",
                "Sao",
                "Nhận xét",
                "Ngày",
                "Trạng thái",
                "Thao tác",
              ].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="max-w-56 whitespace-normal">
                  {r.productName}
                  <div className="text-xs text-muted-foreground">
                    {r.productSku}
                  </div>
                </TableCell>
                <TableCell>
                  {r.displayName}
                  <div className="text-xs text-muted-foreground">
                    {r.customerEmail}
                  </div>
                </TableCell>
                <TableCell>{r.rating}/5</TableCell>
                <TableCell className="max-w-sm min-w-48 break-words whitespace-pre-wrap">
                  {r.comment ?? "—"}
                </TableCell>
                <TableCell>{formatVietnamTime(r.createdAt)}</TableCell>
                <TableCell className="max-w-52 break-words whitespace-normal">
                  <Badge variant={r.isHidden ? "secondary" : "outline"}>
                    {r.isHidden ? "Đã ẩn" : "Đang hiện"}
                  </Badge>
                  {r.isHidden && <p className="mt-1 text-xs">{r.hiddenNote}</p>}
                </TableCell>
                <TableCell>
                  <ReviewAction key={r.version} review={r} />
                </TableCell>
              </TableRow>
            ))}
            {!data.items.length && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center">
                  Không có đánh giá phù hợp.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination
        page={data.page}
        pageCount={Math.ceil(data.totalCount / data.pageSize)}
        getHref={(page) => REVIEWS_PATH + toQueryString({ ...filters, page })}
      />
    </div>
  );
}
