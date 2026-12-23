import Form from "next/form";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatVietnamTime } from "@/lib/vietnam-time";
import {
  RESELLERS_PATH,
  toQueryString,
  type ResellerFilters,
} from "../reseller-filters";
import type { ResellerPage } from "../types";
import { LevelEditor } from "./level-editor";

export function ResellerList({
  data,
  filters,
}: {
  data: ResellerPage;
  filters: ResellerFilters;
}) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Đại lý</h1>
      <Form action={RESELLERS_PATH} className="flex max-w-lg gap-2">
        <Input
          key={filters.search}
          name="search"
          type="search"
          aria-label="Email hoặc họ tên"
          placeholder="Email hoặc họ tên"
          maxLength={100}
          defaultValue={filters.search}
        />
        <Button type="submit">Tìm kiếm</Button>
      </Form>
      {!filters.search && (
        <p className="text-sm text-muted-foreground">
          Chỉ hiển thị đại lý. Tìm theo email hoặc họ tên để cấp quyền đại lý
          cho khách hàng.
        </p>
      )}
      {!data.items.length ? (
        <p>Không tìm thấy tài khoản.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {["Email", "Họ tên", "Ngày tạo", "Cấp đại lý"].map((title) => (
                <TableHead key={title}>{title}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.userId}>
                <TableCell>{item.email}</TableCell>
                <TableCell>{item.fullName}</TableCell>
                <TableCell>
                  {item.createdAt ? formatVietnamTime(item.createdAt) : "—"}
                </TableCell>
                <TableCell>
                  <LevelEditor item={item} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Pagination
        page={data.page}
        pageCount={Math.ceil(data.totalCount / data.pageSize)}
        getHref={(page) => RESELLERS_PATH + toQueryString({ ...filters, page })}
      />
    </div>
  );
}
