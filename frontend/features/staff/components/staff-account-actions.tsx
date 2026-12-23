"use client";
import { loadFullPage } from "@/lib/account/load-full-page";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AdminDeleteButton } from "@/components/admin-delete-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveToApi, getSaveErrorMessage } from "@/lib/api/save-to-api";
import type { StaffAccount } from "../types";

export function StaffAccountActions({ account }: { account: StaffAccount }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setBusy(true);
    const result = await saveToApi(
      "PUT",
      `/api/admin/staff/${account.id}/email`,
      { email },
    );
    setBusy(false);
    if (result.status === "saved") {
      setEditing(false);
      if (account.isCurrentUser) loadFullPage("/admin/sign-in");
      else router.refresh();
    } else
      setError(
        result.status === "duplicate"
          ? "Email này đã có tài khoản."
          : result.status === "invalid"
            ? "Email không hợp lệ."
            : getSaveErrorMessage(result),
      );
  }
  return editing ? (
    <form
      onSubmit={submit}
      className="max-w-xs space-y-2 text-left whitespace-normal"
    >
      <label>
        Email mới
        <Input
          name="email"
          type="email"
          required
          maxLength={256}
          defaultValue={account.email}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Đổi email sẽ đăng xuất tài khoản này.
      </p>
      <Button size="sm" disabled={busy} type="submit">
        Lưu
      </Button>{" "}
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => setEditing(false)}
      >
        Hủy
      </Button>
    </form>
  ) : (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          setError(null);
          setEditing(true);
        }}
      >
        Đổi email
      </Button>
      <AdminDeleteButton
        resource="staff"
        id={account.id}
        confirmation={`Xóa tài khoản nhân viên ${account.email}?`}
      />
    </>
  );
}
