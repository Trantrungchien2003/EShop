import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ArticleForm } from "@/features/articles/components/article-form";
import type { ArticleDetail } from "@/features/articles/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Sửa bài viết" };

type EditArticlePageProps = PageProps<"/admin/articles/[id]">;

export default function EditArticlePage({ params }: EditArticlePageProps) {
  return (
    <RoleGate>
      <EditArticle params={params} />
    </RoleGate>
  );
}

async function EditArticle({ params }: Pick<EditArticlePageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const article = await getFromApi<ArticleDetail>(
    `/api/admin/articles/${encodeURIComponent(id)}`,
  );
  if (!article) notFound();

  return <ArticleForm key={article.version} article={article} />;
}
