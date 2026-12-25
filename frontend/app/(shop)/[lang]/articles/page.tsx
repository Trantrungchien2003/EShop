import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ArticleDate } from "@/features/articles/components/article-view";
import { getFromPublicApi } from "@/lib/api/public-api";
import { readArticleFilters, toQueryString } from "@/lib/articles/filters";
import type { ArticlePage, ArticleSummary } from "@/lib/articles/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildSharedAlternates } from "@/lib/site-url";
import Loading from "./loading";

type Props = PageProps<"/[lang]/articles">;
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: (await getDictionary()).articles.title,
    alternates: buildSharedAlternates(await getLocale(), "/articles"),
  };
}
async function Content({ searchParams }: Props) {
  const [locale, { articles: t }, params] = await Promise.all([
    getLocale(),
    getDictionary(),
    searchParams,
  ]);
  const { kind, page } = readArticleFilters(params);
  const path = "/" + locale + "/articles";
  const query = new URLSearchParams(toQueryString({ kind, page, status: "" }));
  query.set("language", locale);
  const data = await getFromPublicApi<ArticlePage<ArticleSummary>>(
    "/api/articles?" + query,
  );
  if (!data) notFound();
  const pages = Math.ceil(data.totalCount / data.pageSize);
  const href = (page: number) =>
    path + toQueryString({ kind, page, status: "" });
  if (page > Math.max(1, pages)) redirect(href(Math.max(1, pages)));
  return (
    <section className="mx-auto max-w-[90rem] space-y-6 px-4 sm:px-6 lg:px-8">
      <h1 className="border-l-4 border-primary pl-3 text-2xl font-extrabold tracking-tight">
        {t.title}
      </h1>
      <nav className="flex flex-wrap gap-2">
        {(["", "news", "guide"] as const).map((value) => (
          <Link
            key={value}
            href={path + (value ? "?kind=" + value : "")}
            aria-current={kind === value ? "page" : undefined}
            className="inline-flex min-h-11 items-center rounded-xl border bg-card px-4 text-sm font-semibold hover:border-primary aria-current:border-primary aria-current:bg-primary aria-current:text-white sm:min-h-10"
          >
            {t[value || "all"]}
          </Link>
        ))}
      </nav>
      {data.items.length === 0 ? (
        <p className="tile-3d rounded-xl p-10 text-center text-muted-foreground">
          {t.empty}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((item) => (
            <Link
              key={item.id}
              href={path + "/" + item.slug}
              className="group overflow-hidden tile-3d rounded-xl transition-shadow hover:shadow-md"
            >
              {item.coverImageUrl && (
                <Image
                  unoptimized
                  src={item.coverImageUrl}
                  width={1200}
                  height={630}
                  alt=""
                  className="aspect-[1200/630] w-full object-cover"
                />
              )}
              <div className="space-y-3 p-5 wrap-anywhere">
                <div className="flex flex-wrap justify-between gap-2 text-[13px] text-muted-foreground">
                  <span className="font-semibold text-primary-text">
                    {t[item.kind]}
                  </span>
                  <ArticleDate value={item.publishedAt} locale={locale} />
                </div>
                <h2 className="text-xl font-bold group-hover:text-primary-text">
                  {item.title}
                </h2>
                <p className="line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-4 text-sm font-semibold">
          {page > 1 && (
            <Link className="p-3 text-primary-text" href={href(page - 1)}>
              {t.previous}
            </Link>
          )}
          {page} / {pages}
          {page < pages && (
            <Link className="p-3 text-primary-text" href={href(page + 1)}>
              {t.next}
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
export default function ArticlesPage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}
