"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";
import { formatVietnamTime, formatVietnamDate } from "@/lib/vietnam-time";
import {
  type Contact,
  type Note,
  followUpLabel,
} from "@/features/admin-customers/customers";

export function Notes({
  contact,
  notes,
  now,
}: {
  contact: Contact;
  notes: Note[];
  now: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function save(
    method: "POST" | "PUT" | "DELETE",
    note?: Note,
    body?: unknown,
    form?: HTMLFormElement,
  ) {
    setError(null);
    start(async () => {
      const result = await saveToApi(
        method,
        "/api/admin/customers/notes" + (note ? "/" + note.id : ""),
        body,
      );
      if (result.status === "outdated" || result.status === "notFound") {
        window.alert(
          "Ghi chú đã thay đổi hoặc bị xóa. Trang sẽ tải lại dữ liệu mới nhất.",
        );
      } else if (result.status !== "saved") {
        setError(getSaveErrorMessage(result));
        return;
      }
      form?.reset();
      setEditing(null);
      router.refresh();
    });
  }
  function editor(note?: Note) {
    return (
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const data = new FormData(form);
          const text = String(data.get("text")).trim();
          if (!text) {
            setError("Vui lòng nhập nội dung ghi chú.");
            return;
          }
          const followUpOn = data.get("followUpOn") || null;
          if (note)
            save(
              "PUT",
              note,
              {
                text,
                followUpOn,
                version: note.version,
                done: !!note.followUpDoneAt && note.followUpOn === followUpOn,
              },
              form,
            );
          else save("POST", undefined, { ...contact, text, followUpOn }, form);
        }}
      >
        <label className="grid gap-2">
          Nội dung ghi chú
          <Textarea
            name="text"
            defaultValue={note?.text}
            required
            maxLength={2000}
          />
        </label>
        <div className="flex flex-wrap items-end gap-3">
          <label className="grid gap-2">
            Ngày chăm sóc (không bắt buộc)
            <Input
              type="date"
              name="followUpOn"
              defaultValue={note?.followUpOn ?? ""}
            />
          </label>
          <Button type="submit">
            {note ? "Lưu thay đổi" : "Thêm ghi chú"}
          </Button>
          {note && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditing(null)}
            >
              Hủy
            </Button>
          )}
        </div>
      </form>
    );
  }
  return (
    <fieldset disabled={pending} className="min-w-0 space-y-4 text-sm">
      {editor()}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {!notes.length && (
        <p className="text-muted-foreground">Chưa có ghi chú.</p>
      )}
      <ul className="divide-y">
        {notes.map((note) => {
          const date = note.followUpOn;
          const label = date && followUpLabel(date, now);
          return (
            <li key={note.id} className="space-y-2 py-4">
              <p className="break-all text-muted-foreground">
                {note.createdByEmail} · {formatVietnamTime(note.createdAt)}
              </p>
              {editing === note.id ? (
                editor(note)
              ) : (
                <>
                  <p className="break-words whitespace-pre-wrap">{note.text}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {date && (
                      <>
                        <span
                          className={
                            !note.followUpDoneAt && label === "Quá hạn"
                              ? "text-destructive"
                              : "font-medium"
                          }
                        >
                          {note.followUpDoneAt
                            ? "Đã xong · " + formatVietnamDate(date)
                            : label === "Quá hạn"
                              ? label + " · " + formatVietnamDate(date)
                              : label}
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            save("PUT", note, {
                              text: note.text,
                              followUpOn: date,
                              done: !note.followUpDoneAt,
                              version: note.version,
                            })
                          }
                        >
                          {note.followUpDoneAt ? "Mở lại" : "Đã xong"}
                        </Button>
                      </>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditing(note.id)}
                    >
                      Sửa
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => {
                        if (window.confirm("Xóa ghi chú này?"))
                          save("DELETE", note);
                      }}
                    >
                      Xóa
                    </Button>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
