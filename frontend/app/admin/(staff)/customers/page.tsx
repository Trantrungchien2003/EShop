import Link from "next/link";
import { redirect } from "next/navigation";
import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableCell,
  TableRow,
} from "@/components/ui/table";
import {
  type Contact,
  type FollowUp,
  profileHref,
  readCustomerFilters,
} from "@/features/admin-customers/customers";
import { FollowUps } from "@/features/admin-customers/components/follow-ups";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { getFromApi } from "@/lib/api/server-api";
import { formatVietnamTime } from "@/lib/vietnam-time";

export const metadata = { title: "Khách hàng" };
type Props = Pick<PageProps<"/admin/customers">, "searchParams">;
type Results = {
  items: (Contact & {
    names: string[];
    hasAccount: boolean;
    orderCount: number;
    leadCount: number;
    lastActivityAt: string;
  })[];
  page: number;
  pageSize: number;
  totalCount: number;
};

export default function CustomersPage(props: Props) {
  return (
    <RoleGate allowed={["Sales"]}>
      <Customers searchParams={props.searchParams} />
    </RoleGate>
  );
}
async function Customers({ searchParams }: Props) {
  const { search, page } = readCustomerFilters(await searchParams);
  return (
    <div className="space-y-6">
      <h1 className="font-heading text-2xl font-semibold">Khách hàng</h1>
      <form action="/admin/customers" className="flex max-w-xl gap-2">
        <Input
          name="search"
          type="search"
          minLength={2}
          maxLength={254}
          defaultValue={search}
          placeholder="Tên, số điện thoại hoặc email"
          aria-label="Tên, số điện thoại hoặc email"
        />
        <Button type="submit">Tìm kiếm</Button>
        {search && (
          <Link
            className="self-center text-sm whitespace-nowrap text-primary-text hover:underline"
            href="/admin/customers"
          >
            Xóa lọc
          </Link>
        )}
      </form>
      {search ? <Matches search={search} page={page} /> : <Schedule />}
    </div>
  );
}
async function Schedule() {
  const [due, upcoming] = await Promise.all(
    ["today", "upcoming"].map((due) =>
      getFromApi<FollowUp[]>("/api/admin/customers/follow-ups?due=" + due),
    ),
  );
  if (!due || !upcoming) throw new Error("Không tải được lịch chăm sóc.");
  return (
    <>
      <FollowUps title="Hôm nay và quá hạn" items={due} />
      <FollowUps title="7 ngày tới" items={upcoming} />
    </>
  );
}
async function Matches({ search, page }: { search: string; page: number }) {
  const query = (p: number) =>
    "?search=" + encodeURIComponent(search) + "&page=" + p;
  const data = await getFromApi<Results>("/api/admin/customers" + query(page));
  if (!data) throw new Error("Không tải được danh sách khách hàng.");
  const pages = Math.ceil(data.totalCount / data.pageSize);
  if (page > Math.max(1, pages))
    redirect("/admin/customers" + query(Math.max(1, pages)));
  if (!data.items.length)
    return (
      <p className="text-muted-foreground">
        Không tìm thấy khách hàng phù hợp.
      </p>
    );
  return (
    <>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {[
                "Liên hệ",
                "Tên",
                "Tài khoản",
                "Đơn hàng",
                "Yêu cầu báo giá",
                "Hoạt động gần nhất",
              ].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((item) => (
              <TableRow key={profileHref(item)} className="relative">
                <TableCell>
                  <Link
                    className="font-medium text-primary-text after:absolute after:inset-0 hover:underline"
                    href={profileHref(item)}
                  >
                    {item.phone ?? item.email}
                  </Link>
                </TableCell>
                <TableCell className="max-w-64 whitespace-normal">
                  {item.names.join(", ") || "—"}
                </TableCell>
                <TableCell>
                  {item.hasAccount ? (
                    <Badge variant="secondary">Có tài khoản</Badge>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>{item.orderCount}</TableCell>
                <TableCell>{item.leadCount}</TableCell>
                <TableCell>{formatVietnamTime(item.lastActivityAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <Pagination
        page={page}
        pageCount={pages}
        getHref={(p) => "/admin/customers" + query(p)}
      />
    </>
  );
}
