import Image from "next/image";
import { ArticleBody } from "@/components/article-body";
import type { Article } from "@/lib/articles/types";
import type { Currency } from "@/lib/format-price";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

export function ArticleDate({
  value,
  locale,
}: {
  value: string;
  locale: Locale;
}) {
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat(locale === "vi" ? "vi-VN" : "en-GB", {
        dateStyle: "long",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(new Date(value))}
    </time>
  );
}
export function ArticleView({
  article,
  locale,
  currency,
  dictionary,
}: {
  article: Article;
  locale: Locale;
  currency: Currency;
  dictionary: Dictionary;
}) {
  const text = article[locale];
  const { publishedAt, updatedAt, coverImageUrl } = article;
  return (
    <article
      lang={locale}
      className="mx-auto max-w-5xl space-y-6 py-2 text-foreground sm:py-4"
    >
      <header className="mx-auto max-w-[70ch] space-y-4 text-base wrap-anywhere">
        <p className="text-sm font-bold text-primary-text">
          {dictionary.articles[article.kind]}
        </p>
        <h1 className="text-2xl leading-tight font-extrabold tracking-tight sm:text-4xl">
          {text.title}
        </h1>
        {publishedAt && (
          <div className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
            <ArticleDate value={publishedAt} locale={locale} />
            {updatedAt.slice(0, 10) > publishedAt.slice(0, 10) && (
              <span>
                {dictionary.articles.updated}{" "}
                <ArticleDate value={updatedAt} locale={locale} />
              </span>
            )}
          </div>
        )}
        <p className="text-lg leading-relaxed font-medium">{text.summary}</p>
      </header>
      {coverImageUrl && (
        <Image
          unoptimized
          loading="eager"
          src={coverImageUrl}
          alt=""
          width={1200}
          height={630}
          className="h-auto w-full rounded-xl"
        />
      )}
      <ArticleBody
        body={text.body}
        products={article.products}
        locale={locale}
        currency={currency}
        labels={dictionary.product}
      />
    </article>
  );
}
