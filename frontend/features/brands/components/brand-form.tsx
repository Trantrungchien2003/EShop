"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { NameSlugFields } from "@/components/name-slug-fields";
import { SaveBar } from "@/components/save-bar";
import { VisibleField } from "@/components/visible-field";
import { getSaveErrorMessage, saveToApi } from "@/lib/api/save-to-api";

import type { Brand } from "../types";

export function BrandForm({ brand }: { brand?: Brand }) {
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
      name: String(formData.get("name") ?? ""),
      slug: String(formData.get("slug") ?? ""),
      isActive: formData.has("isActive"),
    };

    const result = brand
      ? await saveToApi("PUT", `/api/admin/brands/${brand.id}`, body)
      : await saveToApi("POST", "/api/admin/brands", body);

    if (result.status === "saved") {
      // Replacing keeps the saved form out of the browser's history.
      router.replace("/admin/brands");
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
        {brand ? "Sửa thương hiệu" : "Thêm thương hiệu"}
      </h1>
      <form method="post" onSubmit={handleSubmit} className="space-y-6">
        <NameSlugFields
          nameLabel="Tên thương hiệu"
          defaultName={brand?.name}
          defaultSlug={brand?.slug}
          nameMaxLength={100}
          isSlugTaken={duplicateFields.includes("slug")}
        />

        <VisibleField
          defaultChecked={brand ? brand.isActive : true}
          hint="Khi ẩn, thương hiệu không còn trong bộ lọc. Sản phẩm của thương hiệu vẫn được bán."
        />

        {!brand && (
          <p className="text-sm text-muted-foreground">
            Lưu xong, bấm Sửa ở thương hiệu vừa thêm để tải logo lên.
          </p>
        )}

        <SaveBar saving={saving} error={error} cancelHref="/admin/brands" />
      </form>
    </div>
  );
}
