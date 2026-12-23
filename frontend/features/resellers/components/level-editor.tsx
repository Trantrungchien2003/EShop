"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { saveToApi } from "@/lib/api/save-to-api";
import type { Reseller } from "../types";

export function LevelEditor({ item }: { item: Reseller }) {
  const router = useRouter();
  const [level, setLevel] = useState(String(item.resellerLevel ?? ""));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  async function save() {
    setSaving(true);
    setMessage("");
    const result = await saveToApi(
      "PUT",
      "/api/admin/resellers/" + item.userId,
      { resellerLevel: level ? Number(level) : null },
    );
    setSaving(false);
    if (result.status === "saved") {
      setMessage("Đã lưu cấp đại lý.");
      router.refresh();
    } else
      setMessage(
        result.status === "notFound"
          ? "Không tìm thấy khách hàng."
          : "Không lưu được. Vui lòng thử lại.",
      );
  }
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <select
          aria-label={"Cấp đại lý của " + item.email}
          className="h-9 rounded-md border bg-background px-2"
          disabled={saving}
          value={level}
          onChange={(event) => {
            setLevel(event.target.value);
            setMessage("");
          }}
        >
          <option value="">Không phải đại lý</option>
          {[1, 2, 3].map((value) => (
            <option key={value} value={value}>
              Cấp {value}
            </option>
          ))}
        </select>
        <Button disabled={saving} onClick={save}>
          Lưu
        </Button>
      </div>
      <p role="status" className="text-sm">
        {message}
      </p>
    </div>
  );
}
