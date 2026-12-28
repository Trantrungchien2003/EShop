import { ArrowRightIcon, NewspaperIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ArticleDate } from "@/components/article-date";
import { getFromPublicApi } from "@/lib/api/public-api";
import type { ArticlePage, ArticleSummary } from "@/lib/articles/types";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

import {
  HomeSectionHeading,
  SEE_ALL_ARROW_CLASS,
  SEE_ALL_LINK_CLASS,
} from "./home-section-heading";

const MAX_ARTICLES = 3;

type HomeArticlesProps = {
  locale: Locale;
  heading: string;
  seeAllLabel: string;
  labels: Dictionary["articles"];
};

/** The newest published articles; hides when there are none or they do not load. */
export async function HomeArticles({
  locale,
  heading,
  seeAllLabel,
  labels,
}: HomeArticlesProps) {
  const page = await getFromPublicApi<ArticlePage<ArticleSummary>>(
    `/api/articles?language=${locale}&page=1&pageSize=${MAX_ARTICLES}`,
  ).catch(() => null);
  if (!page || page.items.length === 0) return null;

  return (
    <section aria-labelledby="home-articles-title" className="pt-10">
      <HomeSectionHeading
        id="home-articles-title"
        title={heading}
        action={
          <Link href={`/${locale}/articles`} className={SEE_ALL_LINK_CLASS}>
            <span>
              {seeAllLabel}
              <span className="sr-only">: {labels.title}</span>
            </span>
            <ArrowRightIcon
              className={SEE_ALL_ARROW_CLASS}
              aria-hidden="true"
            />
          </Link>
        }
      />

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {page.items.map((item) => (
          <li key={item.id} className="min-w-0 sm:max-lg:last:odd:col-span-2">
            <Link
              href={`/${locale}/articles/${item.slug}`}
              className="group flex h-full flex-col overflow-hidden tile-3d rounded-xl transition-[border-color,box-shadow] duration-200 hover:border-primary/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none dark:hover:border-primary-text/30"
            >
              {item.coverImageUrl ? (
                <Image
                  unoptimized
                  src={item.coverImageUrl}
                  width={1200}
                  height={630}
                  alt=""
                  className="aspect-[1200/630] w-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex aspect-[1200/630] w-full items-center justify-center bg-muted text-primary-text"
                >
                  <NewspaperIcon className="size-10" />
                </span>
              )}
              <div className="space-y-2.5 p-5 wrap-anywhere">
                <div className="flex flex-wrap justify-between gap-2 text-[13px] text-muted-foreground">
                  <span className="font-semibold text-primary-text">
                    {labels[item.kind]}
                  </span>
                  <ArticleDate value={item.publishedAt} locale={locale} />
                </div>
                <h3 className="line-clamp-2 text-lg leading-snug font-bold group-hover:text-primary-text">
                  {item.title}
                </h3>
                <p className="line-clamp-3 text-[15px] leading-relaxed text-muted-foreground">
                  {item.summary}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
