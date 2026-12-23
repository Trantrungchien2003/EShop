import Form from "next/form";
import Link from "next/link";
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
  ACCOUNTS_PATH,
  toQueryString,
  type AccountFilters,
} from "../account-filters";
import type { AccountPage } from "../types";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { AccountStatus } from "./account-status";

export function AccountList({
  data,
  filters,
}: {
  data: AccountPage;
  filters: AccountFilters;
}) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Tài khoản khách</h1>
      <Form action={ACCOUNTS_PATH} className="flex flex-wrap gap-2">
        <Input
          className="max-w-sm"
          key={`search-${filters.search}`}
          name="search"
          type="search"
          aria-label="Họ tên, email hoặc số điện thoại"
          placeholder="Họ tên, email hoặc số điện thoại"
          maxLength={100}
          defaultValue={filters.search}
        />
        <NativeSelect
          name="status"
          key={`status-${filters.status}`}
          aria-label="Trạng thái"
          defaultValue={filters.status}
        >
          <NativeSelectOption value="">Tất cả</NativeSelectOption>
          <NativeSelectOption value="active">Đang hoạt động</NativeSelectOption>
          <NativeSelectOption value="locked">Đã khóa</NativeSelectOption>
        </NativeSelect>
        <Button type="submit">Tìm kiếm</Button>
      </Form>
      {!data.items.length ? (
        <p>Không tìm thấy tài khoản.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              {[
                "Họ tên",
                "Email",
                "Điện thoại",
                "Cấp đại lý",
                "Ngày tạo",
                "Trạng thái",
                "Số đơn",
              ].map((title) => (
                <TableHead key={title}>{title}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>
                  <Link
                    className="font-medium underline"
                    href={`${ACCOUNTS_PATH}/${item.id}`}
                  >
                    {item.fullName || "Chi tiết"}
                  </Link>
                </TableCell>
                <TableCell>{item.email}</TableCell>
                <TableCell>{item.phone ?? "—"}</TableCell>
                <TableCell>{item.resellerLevel ?? "—"}</TableCell>
                <TableCell>
                  {item.createdAt ? formatVietnamTime(item.createdAt) : "—"}
                </TableCell>
                <TableCell>
                  <AccountStatus locked={item.isLocked} />
                </TableCell>
                <TableCell>{item.orderCount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Pagination
        page={data.page}
        pageCount={Math.ceil(data.totalCount / data.pageSize)}
        getHref={(page) => ACCOUNTS_PATH + toQueryString({ ...filters, page })}
      />
    </div>
  );
}
