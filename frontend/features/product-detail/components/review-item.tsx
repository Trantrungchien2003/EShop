import { Star } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { Review } from "../types";

export type ReviewLabels = Dictionary["reviews"];
export const RATINGS = [1, 2, 3, 4, 5];

export function Stars({
  rating,
  labels,
}: {
  rating: number;
  labels: ReviewLabels;
}) {
  return (
    <span className="inline-flex text-amber-500">
      <span className="sr-only">
        {labels.stars.replace("{rating}", String(rating))}
      </span>
      {RATINGS.map((n) => (
        <span key={n} aria-hidden className="relative">
          <Star size={18} />
          <span
            className="absolute inset-0 overflow-hidden"
            style={{
              width: Math.max(0, Math.min(1, rating - n + 1)) * 100 + "%",
            }}
          >
            <Star size={18} fill="currentColor" />
          </span>
        </span>
      ))}
    </span>
  );
}

export function ReviewItem({
  item,
  labels,
  locale,
}: {
  item: Review;
  labels: ReviewLabels;
  locale: Locale;
}) {
  return (
    <article className="space-y-2 border-t pt-4 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <strong className="break-all">{item.displayName}</strong>
        <Stars rating={item.rating} labels={labels} />
        <time className="text-muted-foreground" dateTime={item.createdAt}>
          {new Date(item.createdAt).toLocaleDateString(locale, {
            timeZone: "Asia/Ho_Chi_Minh",
          })}
        </time>
      </div>
      {item.comment && (
        <p className="break-words whitespace-pre-wrap">{item.comment}</p>
      )}
    </article>
  );
}
