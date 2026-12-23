import { AdminDeleteButton } from "@/components/admin-delete-button";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { CategoryForm } from "@/features/categories/components/category-form";
import type { Category } from "@/features/categories/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Sửa danh mục" };

type EditCategoryPageProps = PageProps<"/admin/categories/[id]">;

export default function EditCategoryPage({ params }: EditCategoryPageProps) {
  return (
    <RoleGate>
      <EditCategory params={params} />
    </RoleGate>
  );
}

async function EditCategory({ params }: Pick<EditCategoryPageProps, "params">) {
  const { id } = await params;
  const category = await getFromApi<Category>(
    `/api/admin/categories/${encodeURIComponent(id)}`,
  );
  if (!category) notFound();
  return (
    <div className="space-y-6">
      <CategoryForm category={category} />
      <AdminDeleteButton
        resource="categories"
        id={category.id}
        confirmation={`Xóa danh mục “${category.vi.name}”?`}
      />
    </div>
  );
}
