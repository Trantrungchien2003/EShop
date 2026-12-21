import type { Brand } from "@/features/brands/types";
import type { Category } from "@/features/categories/types";
import type { Option } from "@/features/products/types";
import { getFromApi } from "@/lib/api/server-api";

type Options = { categories: Option[]; brands: Option[] };

/** The categories and brands to choose from, hidden ones included. */
export async function getOptions(): Promise<Options> {
  const [categories, brands] = await Promise.all([
    getFromApi<Category[]>("/api/admin/categories"),
    getFromApi<Brand[]>("/api/admin/brands"),
  ]);
  return {
    categories: (categories ?? []).map(({ id, vi, isActive }) => ({
      id,
      label: getLabel(vi.name, isActive),
    })),
    brands: (brands ?? []).map(({ id, name, isActive }) => ({
      id,
      label: getLabel(name, isActive),
    })),
  };
}

function getLabel(name: string, isActive: boolean): string {
  return isActive ? name : `${name} (đã ẩn)`;
}
