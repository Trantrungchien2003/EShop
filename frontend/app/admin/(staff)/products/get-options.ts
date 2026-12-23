import type { Brand } from "@/features/brands/types";
import type { Category } from "@/features/categories/types";
import type { Option } from "@/features/products/types";
import { fetchWithSession, getFromApi } from "@/lib/api/server-api";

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

async function draftsAvailable(): Promise<boolean> {
  try {
    const response = await fetchWithSession(
      "/api/admin/products/description-draft/status",
    );
    if (!response?.ok) return false;
    return (await response.json()).available === true;
  } catch {
    return false;
  }
}

export async function getFormOptions() {
  const [options, draftAvailable] = await Promise.all([
    getOptions(),
    draftsAvailable(),
  ]);
  return { ...options, draftAvailable };
}

function getLabel(name: string, isActive: boolean): string {
  return isActive ? name : `${name} (đã ẩn)`;
}
