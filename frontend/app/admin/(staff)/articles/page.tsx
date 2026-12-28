import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ArticleList } from "@/features/articles/components/article-list";
import { readArticleFilters, toQueryString } from "@/lib/articles/filters";
import type { ArticlePage } from "@/features/articles/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Bài viết" };

type ArticlesPageProps = PageProps<"/admin/articles">;

export default function ArticlesPage({ searchParams }: ArticlesPageProps) {
  return (
    <RoleGate>
      <Articles searchParams={searchParams} />
    </RoleGate>
  );
}

async function Articles({
  searchParams,
}: Pick<ArticlesPageProps, "searchParams">) {
  const filters = readArticleFilters(await searchParams);
  const [data, hidden] = await Promise.all([
    getFromApi<ArticlePage>(`/api/admin/articles${toQueryString(filters)}`),
    getFromApi<ArticlePage>("/api/admin/articles?status=hidden&pageSize=1"),
  ]);
  if (!data) {
    throw new Error("The article list is missing in the API.");
  }

  const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  if (filters.page > lastPage) {
    redirect("/admin/articles" + toQueryString({ ...filters, page: lastPage }));
  }

  return (
    <ArticleList
      data={data}
      filters={filters}
      hiddenCount={hidden?.totalCount ?? 0}
    />
  );
}
