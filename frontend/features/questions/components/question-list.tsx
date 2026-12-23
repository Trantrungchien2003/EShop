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
  QUESTIONS_PATH,
  toQueryString,
  type QuestionFilters,
} from "../question-filters";
import type { QuestionPage } from "../types";
import { QuestionAction } from "./question-action";

export function QuestionList({
  data,
  filters,
}: {
  data: QuestionPage;
  filters: QuestionFilters;
}) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Hỏi đáp</h1>
      <Form
        key={toQueryString(filters)}
        action={QUESTIONS_PATH}
        className="flex flex-wrap gap-3"
      >
        <Input
          name="search"
          className="max-w-sm"
          defaultValue={filters.search}
          maxLength={100}
          placeholder="Sản phẩm hoặc câu hỏi"
          aria-label="Tìm sản phẩm hoặc câu hỏi"
        />
        <select
          className="rounded-md border px-3 text-sm"
          name="status"
          aria-label="Trạng thái"
          defaultValue={filters.status}
        >
          <option value="pending">Chờ trả lời</option>
          <option value="answered">Đã trả lời</option>
          <option value="rejected">Đã từ chối</option>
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

                "Câu hỏi",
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
                <TableCell className="max-w-48 break-all whitespace-normal">
                  {r.askerName}
                  <div className="text-xs text-muted-foreground">{r.email}</div>
                </TableCell>
                <TableCell className="max-w-sm min-w-48 break-words whitespace-pre-wrap">
                  {r.question}
                </TableCell>
                <TableCell>{formatVietnamTime(r.createdAt)}</TableCell>
                <TableCell className="max-w-52 break-words whitespace-normal">
                  <Badge variant="outline">
                    {
                      {
                        pending: "Chờ trả lời",
                        answered: "Đã trả lời",
                        rejected: "Đã từ chối",
                      }[r.status]
                    }
                  </Badge>
                </TableCell>
                <TableCell>
                  <QuestionAction key={r.version} question={r} />
                </TableCell>
              </TableRow>
            ))}
            {!data.items.length && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center">
                  Không có câu hỏi phù hợp.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pagination
        page={data.page}
        pageCount={Math.ceil(data.totalCount / data.pageSize)}
        getHref={(page) => QUESTIONS_PATH + toQueryString({ ...filters, page })}
      />
    </div>
  );
}
