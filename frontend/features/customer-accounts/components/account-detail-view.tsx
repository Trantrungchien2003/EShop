"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableRow,
  TableHead,
  TableHeader,
  TableCell,
} from "@/components/ui/table";
import { saveToApi, getSaveErrorMessage } from "@/lib/api/save-to-api";
import { formatPrice, fromApiCurrency } from "@/lib/format-price";
import { formatVietnamTime } from "@/lib/vietnam-time";
import type { AccountDetail } from "../types";
import { AccountStatus } from "./account-status";

const STATUS = {
  new: "Mới",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  completed: "Hoàn thành",
  cancelled: "Đã hủy",
};

export function AccountDetailView({ account }: { account: AccountDetail }) {
  const router = useRouter();
  const [current, setCurrent] = useState(account);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [language, setLanguage] = useState("vi");
  const path = `/api/admin/customer-accounts/${account.id}`;
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setNotice("");
    const result = await saveToApi<AccountDetail>("PUT", path, {
      fullName: data.get("fullName"),
      phone: data.get("phone"),
      concurrencyStamp: current.concurrencyStamp,
    });
    setBusy(false);
    setError(
      result.status === "invalid"
        ? result.fields.includes("phone")
          ? "Số điện thoại không hợp lệ."
          : "Vui lòng nhập họ tên, tối đa 100 ký tự."
        : getSaveErrorMessage(result),
    );
    if (result.status === "saved" && result.data) {
      setCurrent(result.data);
      setNotice("Đã lưu thông tin.");
    }
  }
  async function action(kind: "lock" | "unlock" | "reset-link") {
    if (
      kind === "lock" &&
      !window.confirm(
        `Khóa tài khoản ${account.email}? Khách sẽ bị đăng xuất ngay.`,
      )
    )
      return;
    setBusy(true);
    setNotice("");
    const result = await saveToApi(
      "POST",
      path + "/" + kind,
      kind === "reset-link" ? { language } : undefined,
    );
    setError(getSaveErrorMessage(result));
    if (result.status === "saved" && kind !== "reset-link") {
      router.refresh();
      return;
    }
    if (result.status === "saved")
      setNotice(`Đã yêu cầu gửi link đặt lại mật khẩu đến ${account.email}.`);
    setBusy(false);
  }
  return (
    <div className="max-w-4xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold break-all">{account.email}</h1>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link
            className="underline"
            href={`/admin/customers/profile?email=${encodeURIComponent(account.email)}`}
          >
            Hồ sơ khách hàng
          </Link>
          <Link className="underline" href="/admin/resellers">
            Đại lý{account.resellerLevel ? ` cấp ${account.resellerLevel}` : ""}
          </Link>
          {account.createdAt && (
            <span>Ngày tạo: {formatVietnamTime(account.createdAt)}</span>
          )}
        </div>
      </header>
      <form
        key={current.concurrencyStamp}
        className="grid max-w-xl gap-4 sm:grid-cols-2"
        onSubmit={save}
      >
        <TextField
          label="Họ tên"
          name="fullName"
          required
          maxLength={100}
          defaultValue={current.fullName ?? ""}
        />
        <TextField
          label="Điện thoại"
          name="phone"
          type="tel"
          maxLength={40}
          defaultValue={current.phone ?? ""}
        />
        <Button className="justify-self-start" type="submit" disabled={busy}>
          Lưu
        </Button>
      </form>
      <div className="space-y-4 border-y py-4">
        <div className="flex flex-wrap items-center gap-3">
          <AccountStatus locked={account.isLocked} />
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => action(account.isLocked ? "unlock" : "lock")}
          >
            {account.isLocked ? "Mở khóa" : "Khóa"}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <NativeSelect
            aria-label="Ngôn ngữ email"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            <NativeSelectOption value="vi">Tiếng Việt</NativeSelectOption>
            <NativeSelectOption value="en">Tiếng Anh</NativeSelectOption>
          </NativeSelect>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => action("reset-link")}
          >
            Gửi link đặt lại mật khẩu
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      <h2 className="text-lg font-semibold">
        Đơn hàng gần nhất ({account.orders.length}/{account.orderCount})
      </h2>
      {account.orders.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              {["Mã đơn", "Ngày tạo", "Trạng thái", "Tổng tiền"].map(
                (title) => (
                  <TableHead key={title}>{title}</TableHead>
                ),
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {account.orders.map((order) => (
              <TableRow key={order.id}>
                <TableCell>
                  <Link
                    className="underline"
                    href={`/admin/orders/${order.id}`}
                  >
                    {order.code}
                  </Link>
                </TableCell>
                <TableCell>{formatVietnamTime(order.createdAt)}</TableCell>
                <TableCell>{STATUS[order.status]}</TableCell>
                <TableCell>
                  {formatPrice(order.total, fromApiCurrency(order.currency))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <p>Chưa có đơn hàng.</p>
      )}
      <AdminDeleteButton
        resource="customer-accounts"
        id={account.id}
        label="Xóa tài khoản"
        confirmation={`Xóa tài khoản ${account.email}? Đơn hàng vẫn được giữ lại. Ghi chú và đánh giá sẽ bị xóa.`}
      />
    </div>
  );
}
