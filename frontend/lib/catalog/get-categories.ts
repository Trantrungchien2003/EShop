import "server-only";

import { cache } from "react";
import { unstable_rethrow } from "next/navigation";

import { getFromPublicApi } from "@/lib/api/public-api";

import type { CatalogCategory } from "./types";

export type { CatalogCategory, CategoryTranslation } from "./types";

/** Lists visible categories, deduplicated across layout, metadata and page within one request. */
export const getCategories = cache(async (): Promise<CatalogCategory[]> => {
  const categories =
    await getFromPublicApi<CatalogCategory[]>("/api/categories");
  return categories ?? [];
});

/** For menus: without an answer from the API they stay empty, and the rest of the page still works. */
export async function getMenuCategories(): Promise<CatalogCategory[]> {
  try {
    return await getCategories();
  } catch (error) {
    // Next.js uses errors for its own signals, such as redirects.
    unstable_rethrow(error);
    console.error("The categories could not be loaded.", error);
    return [];
  }
}
