"use client";
import { appendReviewPage } from "../review-pages";
import { useId, useRef, type FormEvent, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Locale } from "@/lib/i18n/locales";
import type { Question, QuestionPage } from "../types";
import { QuestionItem, type QuestionLabels } from "./question-item";

import { Input } from "@/components/ui/input";
import type { RequestIdState } from "@/lib/request-id";
import { prepareQuestion } from "../question-request";
type Props = { productId: number; labels: QuestionLabels; locale: Locale };

export function QuestionForm({ productId, locale, labels }: Props) {
  const websiteId = useId();
  const previous = useRef<RequestIdState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<
    "success" | "invalid" | "limit" | "error" | null
  >(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const { state, body } = prepareQuestion(
      productId,
      locale,
      new FormData(form),
      previous.current,
    );
    if (!body.askerName || body.question.length < 5) {
      setMessage("invalid");
      return;
    }
    previous.current = state;
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(
        "/api/products/" + productId + "/questions",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok) {
        setMessage(
          response.status === 429
            ? "limit"
            : response.status === 400
              ? "invalid"
              : "error",
        );
        return;
      }
      previous.current = null;
      form.reset();
      setMessage("success");
    } catch {
      setMessage("error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} onChange={() => setMessage(null)} method="post">
      <fieldset
        disabled={busy}
        className="max-w-2xl space-y-4 rounded-xl border p-4 text-sm"
      >
        {/* Off-screen trap field: never visible or reachable by people or assistive technology. */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -top-[9999px] left-0 h-px w-px overflow-hidden opacity-0"
        >
          <label htmlFor={websiteId}>Website</label>
          <input
            id={websiteId}
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>
            {labels.name}
            <Input
              name="askerName"
              autoComplete="name"
              required
              maxLength={100}
            />
          </label>
          <label>
            {labels.email}
            <Input
              type="email"
              name="email"
              autoComplete="email"
              maxLength={256}
            />
            <span className="text-xs text-muted-foreground">{labels.hint}</span>
          </label>
        </div>
        <label className="block">
          {labels.question}
          <Textarea name="question" required minLength={5} maxLength={1000} />
        </label>
        <label className="flex items-start gap-2">
          <input
            className="mt-1 accent-primary"
            type="checkbox"
            name="hasConsented"
            required
          />
          <span>
            {labels.consent}{" "}
            <Link
              className="underline"
              href={"/" + locale + "/policies/privacy"}
            >
              {labels.privacy}
            </Link>
            .
          </span>
        </label>
        {message && (
          <p role={message === "success" ? "status" : "alert"}>
            {labels[message]}
          </p>
        )}
        <Button type="submit">{labels.send}</Button>
      </fieldset>
    </form>
  );
}
export function MoreQuestions({
  productId,
  locale,
  labels,
  firstIds,
}: Props & { firstIds: number[] }) {
  const [items, setItems] = useState<Question[]>([]);
  const [next, setNext] = useState(2);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function load() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(
        "/api/products/" +
          productId +
          "/questions?page=" +
          next +
          "&pageSize=5",
      );
      if (!response.ok) throw new Error();
      const page: QuestionPage = await response.json();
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
        <QuestionItem
          key={item.id}
          item={item}
          labels={labels}
          locale={locale}
        />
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
