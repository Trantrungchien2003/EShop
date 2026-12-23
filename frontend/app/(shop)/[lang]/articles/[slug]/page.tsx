import { cache, Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ArticleView } from "@/features/articles/components/article-view";
import { getFromPublicApi } from "@/lib/api/public-api";
import type { Article } from "@/lib/articles/types";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import { buildArticleJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";
import {
  buildLanguageAlternates,
  getSiteUrl,
  toAbsoluteUrl,
} from "@/lib/site-url";
import Loading from "./loading";

type Props = PageProps<"/[lang]/articles/[slug]">;
const getArticle = cache((slug: string, locale: Locale) =>
  getFromPublicApi<Article>(
    "/api/articles/" + encodeURIComponent(slug) + "?language=" + locale,
  ),
);
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [locale, { slug }] = await Promise.all([getLocale(), params]);
  const article = await getArticle(slug, locale);
  if (!article) return {};
  const { title, summary: description } = article[locale];
  return {
    title,
    description,
    alternates: buildLanguageAlternates(locale, {
      vi: "/vi/articles/" + article.vi.slug,
      en: "/en/articles/" + article.en.slug,
    }),
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: article.publishedAt ?? undefined,
      modifiedTime: article.updatedAt,
      images: article.coverImageUrl
        ? [toAbsoluteUrl(article.coverImageUrl)]
        : [],
    },
  };
}

async function Content({ params }: Props) {
  const [locale, { slug }] = await Promise.all([getLocale(), params]);
  const [article, dictionary, region] = await Promise.all([
    getArticle(slug, locale),
    getDictionary(),
    getRegion(),
  ]);
  if (!article?.publishedAt) notFound();
  const text = article[locale];
  if (text.slug !== slug) redirect("/" + locale + "/articles/" + text.slug);
  const data = buildArticleJsonLd({
    ...text,
    locale,
    siteUrl: getSiteUrl(),
    publishedAt: article.publishedAt,
    updatedAt: article.updatedAt,
    coverImageUrl: article.coverImageUrl,
  });
  return (
    <div className="px-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
      />
      <ArticleView
        article={article}
        dictionary={dictionary}
        currency={getCurrency(region)}
        locale={locale}
      />
    </div>
  );
}
export default function ArticlePage(props: Props) {
  return (
    <Suspense fallback={<Loading />}>
      <Content {...props} />
    </Suspense>
  );
}
