import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { CategoryTable } from "@/features/categories/components/category-table";
import type { Category } from "@/features/categories/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Danh mục" };

export default function CategoriesPage() {
  return (
    <RoleGate>
      <Categories />
    </RoleGate>
  );
}

async function Categories() {
  const categories = await getFromApi<Category[]>("/api/admin/categories");
  return <CategoryTable categories={categories ?? []} />;
}
