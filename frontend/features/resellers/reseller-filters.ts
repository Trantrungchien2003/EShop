export const RESELLERS_PATH = "/admin/resellers";

export type ResellerFilters = {
  search: string;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

export function readResellerFilters(params: SearchParams): ResellerFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };

  return {
    search: read("search").slice(0, 100),
    page: /^[1-9]\d{0,4}$/.test(read("page")) ? Number(read("page")) : 1,
  };
}

export function toQueryString(filters: ResellerFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}
