import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { Question } from "../types";

export type QuestionLabels = Dictionary["questions"];
export function QuestionItem({
  item,
  labels,
  locale,
}: {
  item: Question;
  labels: QuestionLabels;
  locale: Locale;
}) {
  return (
    <article className="space-y-2 border-t pt-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <strong className="break-all">{item.displayName}</strong>
        <time className="text-muted-foreground" dateTime={item.answeredAt}>
          {new Date(item.answeredAt).toLocaleDateString(locale, {
            timeZone: "Asia/Ho_Chi_Minh",
          })}
        </time>
      </div>
      <p className="break-words whitespace-pre-wrap">{item.question}</p>
      <p className="border-l-2 pl-3 break-words whitespace-pre-wrap">
        <strong>{labels.answer} </strong>
        {item.answer}
      </p>
    </article>
  );
}
