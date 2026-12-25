"use client";
import { appendReviewPage } from "../review-pages";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getSignInHref } from "@/lib/account/account-paths";
import { useCustomerSession } from "@/lib/account/use-customer-session";
import type { Locale } from "@/lib/i18n/locales";
import type { Review, ReviewPage } from "../types";
import { RATINGS, ReviewItem, type ReviewLabels } from "./review-item";

type Props = { productId: number; labels: ReviewLabels; locale: Locale };
type Eligibility = {
  canReview: boolean;
  reason: "alreadyReviewed" | "notPurchased" | null;
  displayName: string;
};

export function ReviewForm({
  productId,
  labels,
  locale,
  slug,
}: Props & { slug: string }) {
  const session = useCustomerSession();
  const router = useRouter();
  const [access, setAccess] = useState<Eligibility>();
  const [rating, setRating] = useState(0);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (session.status !== "signedIn") return;
    const controller = new AbortController();
    async function load() {
      const response = await fetch(
        "/api/account/reviews/eligibility?productId=" + productId,
        { cache: "no-store", signal: controller.signal },
      );
      if (!response.ok) throw new Error();
      const result = await response.json();
      if (!controller.signal.aborted) setAccess(result);
    }
    void load().catch(() => {
      if (!controller.signal.aborted) setError(labels.error);
    });
    return () => controller.abort();
  }, [productId, session.status, labels.error]);

  if (session.status === "loading") return null;
  if (session.status === "guest")
    return (
      <Link
        className="text-primary-text underline"
        href={getSignInHref(
          locale,
          "sign-in",
          "/" + locale + "/products/" + slug + "#reviews",
        )}
      >
        {labels.signIn}
      </Link>
    );
  if (sent) return <p role="status">{labels.thanks}</p>;
  if (!access) return error ? <p role="alert">{error}</p> : null;
  if (!access.canReview)
    return <p>{labels[access.reason ?? "notPurchased"]}</p>;

  async function submit(data: FormData) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          comment: data.get("comment"),
        }),
      });
      if (response.ok) {
        setSent(true);
        router.refresh();
      } else if (response.status === 409) {
        const { reason } = await response.json();
        setAccess({ canReview: false, reason, displayName: "" });
      } else setError(response.status === 429 ? labels.limit : labels.error);
    } catch {
      setError(labels.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="max-w-xl space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit(new FormData(e.currentTarget));
      }}
    >
      <fieldset>
        <legend className="font-medium">{labels.rating}</legend>
        <div className="flex">
          {RATINGS.map((n) => (
            <label key={n} className="relative cursor-pointer p-2">
              <input
                className="peer sr-only"
                required
                type="radio"
                name="rating"
                value={n}
                checked={rating === n}
                onChange={() => setRating(n)}
                aria-label={labels.stars.replace("{rating}", String(n))}
              />
              <Star
                aria-hidden
                className="text-amber-500 peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
                fill={n <= rating ? "currentColor" : "none"}
              />
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block space-y-1 text-sm">
        {labels.comment}
        <Textarea name="comment" maxLength={2000} />
      </label>
      <p className="text-sm text-muted-foreground">
        {labels.name.replace("{displayName}", access.displayName)}
      </p>
      {error && <p role="alert">{error}</p>}
      <Button type="submit" disabled={busy}>
        {labels.send}
      </Button>
    </form>
  );
}

export function MoreReviews({
  productId,
  locale,
  labels,
  firstIds,
}: Props & { firstIds: number[] }) {
  const [items, setItems] = useState<Review[]>([]);
  const [next, setNext] = useState(2);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function load() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(
        "/api/products/" + productId + "/reviews?page=" + next + "&pageSize=5",
      );
      if (!response.ok) throw new Error();
      const page: ReviewPage = await response.json();
      const result = appendReviewPage(firstIds, items, page);
      setItems(result.items);
      setNext(result.next);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {items.map((item) => (
        <ReviewItem key={item.id} item={item} labels={labels} locale={locale} />
      ))}
      {failed && <p role="alert">{labels.error}</p>}
      {next > 0 && (
        <Button variant="outline" disabled={busy} onClick={load}>
          {labels.more}
        </Button>
      )}
    </>
  );
}
