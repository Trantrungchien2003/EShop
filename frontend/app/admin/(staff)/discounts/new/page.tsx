import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import type { Category } from "@/features/categories/types";
import { PICKER_PAGE_SIZE } from "@/features/discounts/api/search-products";
import { DiscountForm } from "@/features/discounts/components/discount-form";
import type {
  CategoryOption,
  PickableProductPage,
} from "@/features/discounts/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Tạo khuyến mãi" };

export default function NewDiscountPage() {
  return (
    <RoleGate>
      <NewDiscount />
    </RoleGate>
  );
}

async function NewDiscount() {
  const [initialProducts, categories] = await Promise.all([
    getFromApi<PickableProductPage>(
      `/api/admin/products?pageSize=${PICKER_PAGE_SIZE}`,
    ),
    getFromApi<Category[]>("/api/admin/categories"),
  ]);
  if (!initialProducts) {
    throw new Error("The product list is missing in the API.");
  }

  const categoryOptions: CategoryOption[] = (categories ?? []).map(
    ({ id, vi, isActive }) => ({
      id,
      label: isActive ? vi.name : `${vi.name} (đã ẩn)`,
    }),
  );

  return (
    <DiscountForm
      initialProducts={initialProducts}
      categories={categoryOptions}
    />
  );
}
