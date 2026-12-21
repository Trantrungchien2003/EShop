"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { NameSlugFields } from "@/components/name-slug-fields";
import { SaveBar } from "@/components/save-bar";
import { TextField } from "@/components/text-field";
import { VisibleField } from "@/components/visible-field";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";

import type { Category } from "../types";

type CategoryFormProps = {
  /** Missing when adding a category. */
  category?: Category;
  nextSortOrder?: number;
};

export function CategoryForm({ category, nextSortOrder }: CategoryFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [duplicateFields, setDuplicateFields] = useState<string[]>([]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setDuplicateFields([]);

    const formData = new FormData(event.currentTarget);
    const body = {
      sortOrder: Number(formData.get("sortOrder")),
      isActive: formData.has("isActive"),
      vi: {
        name: String(formData.get("vi.name") ?? ""),
        slug: String(formData.get("vi.slug") ?? ""),
      },
      en: {
        name: String(formData.get("en.name") ?? ""),
        slug: String(formData.get("en.slug") ?? ""),
      },
    };

    const result = category
      ? await saveToApi("PUT", `/api/admin/categories/${category.id}`, body)
      : await saveToApi("POST", "/api/admin/categories", body);

    if (result.status === "saved") {
      // Replacing keeps the saved form out of the browser's history.
      router.replace("/admin/categories");
      return;
    }

    setError(getSaveErrorMessage(result));
    if (result.status === "duplicate") {
      setDuplicateFields(result.fields);
    }
    setSaving(false);
  }

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="font-heading text-2xl font-semibold">
        {category ? "Sửa danh mục" : "Thêm danh mục"}
      </h1>
      <form method="post" onSubmit={handleSubmit} className="space-y-6">
        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Tiếng Việt</legend>
          <NameSlugFields
            prefix="vi."
            nameLabel="Tên tiếng Việt"
            defaultName={category?.vi.name}
            defaultSlug={category?.vi.slug}
            nameMaxLength={100}
            isSlugTaken={duplicateFields.includes("vi.slug")}
          />
        </fieldset>

        <fieldset className="space-y-4 rounded-lg border border-border p-4">
          <legend className="px-1 text-sm font-medium">Tiếng Anh</legend>
          <NameSlugFields
            prefix="en."
            nameLabel="Tên tiếng Anh"
            defaultName={category?.en.name}
            defaultSlug={category?.en.slug}
            nameMaxLength={100}
            isSlugTaken={duplicateFields.includes("en.slug")}
          />
        </fieldset>

        <TextField
          label="Thứ tự hiển thị"
          name="sortOrder"
          type="number"
          defaultValue={category?.sortOrder ?? nextSortOrder}
          min={0}
          max={9999}
          step={1}
          required
          hint="Số nhỏ hiện trước."
        />

        <VisibleField
          defaultChecked={category ? category.isActive : true}
          hint="Khi ẩn, danh mục không còn trong menu và bộ lọc. Sản phẩm trong danh mục vẫn được bán."
        />

        <SaveBar saving={saving} error={error} cancelHref="/admin/categories" />
      </form>
    </div>
  );
}
