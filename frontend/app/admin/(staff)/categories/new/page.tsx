import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { CategoryForm } from "@/features/categories/components/category-form";
import type { Category } from "@/features/categories/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Thêm danh mục" };

export default function NewCategoryPage() {
  return (
    <RoleGate>
      <NewCategory />
    </RoleGate>
  );
}

async function NewCategory() {
  const categories = await getFromApi<Category[]>("/api/admin/categories");
  const lastSortOrder = Math.max(
    0,
    ...(categories ?? []).map(({ sortOrder }) => sortOrder),
  );
  return <CategoryForm nextSortOrder={lastSortOrder + 1} />;
}
