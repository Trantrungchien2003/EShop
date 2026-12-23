export const ACCOUNTS_PATH = "/admin/customer-accounts";

export type AccountFilters = {
  search: string;
  status: "" | "active" | "locked";
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

export function readAccountFilters(params: SearchParams): AccountFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };

  const status = read("status");
  return {
    status: status === "locked" || status === "active" ? status : "",
    search: read("search").slice(0, 100),
    page: /^[1-9]\d{0,4}$/.test(read("page")) ? Number(read("page")) : 1,
  };
}

export function toQueryString(filters: AccountFilters): string {
  const query = new URLSearchParams();
  if (filters.search) query.set("search", filters.search);
  if (filters.status) query.set("status", filters.status);
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}
