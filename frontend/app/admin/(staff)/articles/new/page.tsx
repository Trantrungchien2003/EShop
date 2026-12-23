import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ArticleForm } from "@/features/articles/components/article-form";

export const metadata: Metadata = { title: "Tạo bài viết" };

export default function NewArticlePage() {
  return (
    <RoleGate>
      <ArticleForm />
    </RoleGate>
  );
}
