import Link from "next/link";
import { notFound } from "next/navigation";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ArticleView } from "@/features/articles/components/article-view";
import { getFromApi } from "@/lib/api/server-api";
import type { Article } from "@/lib/articles/types";
import vi from "@/lib/i18n/dictionaries/vi.json";
import en from "@/lib/i18n/dictionaries/en.json";
type Props = PageProps<"/admin/articles/[id]/preview">;
export default function PreviewPage(props: Props) {
  return (
    <RoleGate>
      <Preview {...props} />
    </RoleGate>
  );
}
async function Preview({ params, searchParams }: Props) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();
  const locale = (await searchParams).language === "en" ? "en" : "vi";
  const path = "/admin/articles/" + id;
  const article = await getFromApi<Article>(
    "/api" + path + "/preview?language=" + locale,
  );
  if (!article) notFound();
  return (
    <div className="space-y-4">
      <p className="rounded-lg bg-muted p-4 font-medium">
        Bản xem trước — khách chưa thấy nếu bài đang ẩn
      </p>
      <nav className="flex flex-wrap gap-4">
        {(["vi", "en"] as const).map((lang) => (
          <Link
            key={lang}
            className="p-2 aria-current:font-bold aria-current:underline"
            aria-current={lang === locale ? "page" : undefined}
            href={path + "/preview?language=" + lang}
          >
            {lang === "vi" ? "Tiếng Việt" : "Tiếng Anh"}
          </Link>
        ))}
        <Link className="ml-auto p-2 underline" href={path}>
          Sửa bài viết
        </Link>
      </nav>
      <div className="shop-theme">
        <ArticleView
          article={article}
          locale={locale}
          dictionary={locale === "vi" ? vi : en}
          currency={locale === "vi" ? "VND" : "USD"}
        />
      </div>
    </div>
  );
}
