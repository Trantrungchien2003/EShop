"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { NameSlugFields } from "@/components/name-slug-fields";
import { SaveBar } from "@/components/save-bar";
import { SelectField } from "@/components/select-field";
import { TextareaField } from "@/components/textarea-field";
import { VisibleField } from "@/components/visible-field";
import { saveToApi, getSaveErrorMessage } from "@/lib/api/save-to-api";
import { articleRequest } from "../article-request";
import type { ArticleDetail } from "../types";
import { ArticlePictures } from "./article-pictures";

export function ArticleForm({ article }: { article?: ArticleDetail }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [duplicates, setDuplicates] = useState<string[]>([]);
  const [summary, setSummary] = useState({
    vi: article?.vi.summary ?? "",
    en: article?.en.summary ?? "",
  });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setErrors({});
    setDuplicates([]);
    const path = "/api/admin/articles";
    const result = await saveToApi<ArticleDetail>(
      article ? "PUT" : "POST",
      article ? path + "/" + article.id : path,
      articleRequest(new FormData(event.currentTarget), article?.version),
    );
    if (result.status === "saved" && result.data) {
      router.replace(
        article ? "/admin/articles" : "/admin/articles/" + result.data.id,
      );
      return;
    }
    if (result.status === "invalid") setErrors(result.errors);
    if (result.status === "duplicate") setDuplicates(result.fields);
    setError(
      result.status === "outdated"
        ? "Bài viết đã thay đổi. Hãy tải lại trang trước khi sửa tiếp."
        : getSaveErrorMessage(result),
    );
    setBusy(false);
  }
  return (
    <div className="max-w-5xl space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold">
          {article ? "Sửa bài viết" : "Tạo bài viết"}
        </h1>
        {article && (
          <Link
            className="underline"
            target="_blank"
            rel="noopener"
            href={"/admin/articles/" + article.id + "/preview"}
          >
            Xem trước
          </Link>
        )}
      </header>
      <form onSubmit={submit} className="space-y-5">
        <SelectField
          label="Loại bài viết"
          name="kind"
          defaultValue={article?.kind ?? "news"}
          error={errors.kind && "Chọn loại bài viết."}
        >
          <option value="news">Tin tức</option>
          <option value="guide">Hướng dẫn mua hàng</option>
        </SelectField>
        <aside className="space-y-1 rounded-xl bg-muted p-4 text-sm leading-relaxed wrap-anywhere">
          <p>
            Để trống một dòng giữa các đoạn. Dùng ## hoặc ### trước tiêu đề, -
            hoặc 1. trước từng mục danh sách.
          </p>
          <p>
            <code>**chữ đậm**</code> · <code>[liên kết](/vi/articles)</code> ·{" "}
            <code>[trang ngoài](https://example.com)</code>
          </p>
          <p>
            Đặt <code>[[product:SKU]]</code> hoặc{" "}
            <code>![mô tả ảnh](địa chỉ ảnh)</code> trên dòng riêng. Tối đa 24 mã
            sản phẩm mỗi ngôn ngữ.
          </p>
          <p>
            {article
              ? "Xem trước chỉ hiển thị nội dung đã lưu."
              : "Lưu lần đầu để tải ảnh và xem trước."}
          </p>
        </aside>
        <div className="grid gap-5 lg:grid-cols-2">
          {(["vi", "en"] as const).map((lang) => {
            const prefix = lang + ".";
            const text = article?.[lang];
            const bodyErrors = errors[prefix + "body"];
            return (
              <fieldset
                key={lang}
                className="min-w-0 space-y-4 rounded-xl border p-5"
              >
                <legend className="px-1 font-semibold">
                  {lang === "vi" ? "Tiếng Việt" : "Tiếng Anh"}
                </legend>
                <NameSlugFields
                  prefix={prefix}
                  nameLabel="Tiêu đề"
                  nameMaxLength={150}
                  slugMaxLength={150}
                  defaultName={text?.title}
                  defaultSlug={text?.slug}
                  isSlugTaken={duplicates.includes(prefix + "slug")}
                  nameError={
                    errors[prefix + "title"] &&
                    "Nhập tiêu đề từ 1 đến 150 ký tự."
                  }
                  slugError={
                    errors[prefix + "slug"] &&
                    "Nhập đường dẫn hợp lệ từ 1 đến 150 ký tự."
                  }
                />
                <TextareaField
                  label="Tóm tắt"
                  required
                  maxLength={300}
                  name={prefix + "summary"}
                  value={summary[lang]}
                  onChange={(e) =>
                    setSummary({ ...summary, [lang]: e.target.value })
                  }
                  hint={summary[lang].length + "/300"}
                  error={
                    errors[prefix + "summary"] &&
                    "Nhập tóm tắt từ 1 đến 300 ký tự."
                  }
                />
                <TextareaField
                  label="Nội dung"
                  required
                  maxLength={50000}
                  name={prefix + "body"}
                  defaultValue={text?.body}
                  className="min-h-80 font-mono"
                  error={bodyErrors
                    ?.map((message) =>
                      /^(Không|Ảnh|Liên|Tối)/.test(message)
                        ? message
                        : "Nhập nội dung từ 1 đến 50.000 ký tự.",
                    )
                    .join(" ")}
                />
              </fieldset>
            );
          })}
        </div>
        <VisibleField
          label="Đăng bài"
          defaultChecked={article?.isPublished ?? false}
          hint="Bật để khách đọc được bài sau khi lưu."
        />
        <SaveBar cancelHref="/admin/articles" saving={busy} error={error} />
      </form>
      {article && (
        <ArticlePictures article={article} busy={busy} setBusy={setBusy} />
      )}
    </div>
  );
}
