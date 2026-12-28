import type { Locale } from "@/lib/i18n/locales";

/** The day an article was published or changed, in Vietnam time. */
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
