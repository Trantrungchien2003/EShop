import type { ArticleKind } from "./types";
export type ArticleFilters = {
  kind: ArticleKind | "";
  status: "published" | "hidden" | "";
  page: number;
};
export function readArticleFilters({
  kind,
  status,
  page,
}: Record<string, string | string[] | undefined>): ArticleFilters {
  return {
    kind: kind === "news" || kind === "guide" ? kind : "",
    status: status === "published" || status === "hidden" ? status : "",
    page:
      typeof page === "string" && /^[1-9]\d{0,4}$/.test(page)
        ? Number(page)
        : 1,
  };
}
export function toQueryString({ kind, status, page }: ArticleFilters) {
  const query = new URLSearchParams();
  if (kind) query.set("kind", kind);
  if (status) query.set("status", status);
  if (page > 1) query.set("page", String(page));
  return query.size ? "?" + query : "";
}
