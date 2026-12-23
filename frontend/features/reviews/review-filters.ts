export const REVIEWS_PATH = "/admin/reviews";
export type ReviewFilters = {
  search: string;
  status: "visible" | "hidden" | "";
  rating: string;
  page: number;
};

export function readReviewFilters(
  params: Record<string, string | string[] | undefined>,
): ReviewFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const status = read("status"),
    rating = read("rating"),
    page = read("page");
  return {
    search: read("search").slice(0, 100),
    status: status === "visible" || status === "hidden" ? status : "",
    rating: /^[1-5]$/.test(rating) ? rating : "",
    page: /^[1-9][0-9]{0,4}$|^100000$/.test(page) ? Number(page) : 1,
  };
}
export function toQueryString({ search, status, rating, page }: ReviewFilters) {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  if (rating) params.set("rating", rating);
  if (page > 1) params.set("page", String(page));
  return params.size ? "?" + params : "";
}
