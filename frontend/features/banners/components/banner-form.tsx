"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { SaveBar } from "@/components/save-bar";
import { TextField } from "@/components/text-field";
import { VisibleField } from "@/components/visible-field";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";
import { toVietnamInput } from "@/lib/vietnam-time";
import { bannerRequest } from "../banner-request";
import type { BannerDetail } from "../types";
import { BannerPicture } from "./banner-picture";

export function BannerForm({ banner }: { banner?: BannerDetail }) {
  const router = useRouter();
  const [current, setCurrent] = useState(banner);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<string[]>([]);
  const invalid = (name: string, message: string) =>
    fields.includes(name) ? message : null;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const body = bannerRequest(new FormData(event.currentTarget), current);
    setBusy(true);
    setError(null);
    setFields([]);
    const path = "/api/admin/banners";
    const result = await saveToApi<BannerDetail>(
      current ? "PUT" : "POST",
      current ? path + "/" + current.id : path,
      body,
    );
    if (result.status === "saved" && result.data) {
      router.replace(
        current ? "/admin/banners" : "/admin/banners/" + result.data.id,
      );
      return;
    }
    if (result.status === "invalid") setFields(result.fields);
    setError(getSaveErrorMessage(result));
    setBusy(false);
  }
  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="font-heading text-2xl font-semibold">
        {banner ? "Sửa banner" : "Tạo banner"}
      </h1>
      <form className="space-y-5" onSubmit={submit}>
        <div className="grid gap-5 md:grid-cols-2">
          {(["vi", "en"] as const).map((lang) => (
            <fieldset
              key={lang}
              className="min-w-0 space-y-4 rounded-xl border p-5"
            >
              <legend className="px-1 font-semibold">
                {lang === "vi" ? "Tiếng Việt" : "Tiếng Anh"}
              </legend>
              <TextField
                label="Tiêu đề"
                name={lang + ".title"}
                defaultValue={banner?.[lang].title}
                required
                maxLength={60}
                error={invalid(
                  lang + ".title",
                  "Nhập tiêu đề từ 1 đến 60 ký tự.",
                )}
              />
              <TextField
                label="Phụ đề"
                name={lang + ".subtitle"}
                defaultValue={banner?.[lang].subtitle ?? ""}
                maxLength={80}
                error={invalid(lang + ".subtitle", "Phụ đề tối đa 80 ký tự.")}
              />
              <TextField
                label="Liên kết"
                name={lang + ".linkPath"}
                defaultValue={banner?.[lang].linkPath ?? ""}
                maxLength={300}
                placeholder={`/${lang}/on-sale`}
                hint={`Để trống hoặc nhập đường dẫn bắt đầu bằng /${lang}/.`}
                error={invalid(
                  lang + ".linkPath",
                  `Dùng đường dẫn trong cửa hàng bắt đầu bằng /${lang}/, không chứa //, \\, dấu hai chấm hoặc khoảng trắng.`,
                )}
              />
            </fieldset>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_1fr_7rem]">
          {(["startAt", "endAt"] as const).map((name) => (
            <TextField
              key={name}
              label={
                name === "startAt"
                  ? "Bắt đầu (giờ Việt Nam)"
                  : "Kết thúc (giờ Việt Nam)"
              }
              name={name}
              required
              type="datetime-local"
              defaultValue={banner ? toVietnamInput(banner[name]) : ""}
              error={invalid(
                name,
                name === "endAt"
                  ? "Giờ kết thúc phải sau giờ bắt đầu."
                  : "Chọn giờ bắt đầu hợp lệ.",
              )}
            />
          ))}
          <TextField
            name="sortOrder"
            type="number"
            label="Thứ tự"
            min={0}
            max={999}
            required
            defaultValue={banner?.sortOrder ?? 0}
            error={invalid("sortOrder", "Nhập số nguyên từ 0 đến 999.")}
          />
        </div>
        <VisibleField
          defaultChecked={banner?.isActive ?? true}
          hint="Banner chỉ xuất hiện trong thời gian đã chọn khi có ảnh máy tính."
        />
        <SaveBar saving={busy} cancelHref="/admin/banners" error={error} />
      </form>
      {current ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Ảnh banner</h2>
          <div className="grid gap-5 md:grid-cols-2">
            {(["desktop", "mobile"] as const).map((kind) => (
              <BannerPicture
                key={kind}
                kind={kind}
                banner={current}
                busy={busy}
                setBusy={setBusy}
                onChange={setCurrent}
              />
            ))}
          </div>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          Lưu banner để tải ảnh lên.
        </p>
      )}
    </div>
  );
}
