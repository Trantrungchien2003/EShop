"use client";

import { useId, type FormEvent } from "react";
import { SearchIcon } from "lucide-react";
import Form from "next/form";
import { usePathname, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAX_SEARCH_LENGTH,
  normalizeSearchQuery,
} from "@/lib/catalog/search-query";
import type { Locale } from "@/lib/i18n/locales";

export type SearchBoxLabels = {
  label: string;
  placeholder: string;
  submit: string;
};

type SearchBoxFormProps = {
  locale: Locale;
  initialQuery: string;
  labels: SearchBoxLabels;
};

type SearchBoxProps = {
  locale: Locale;
  labels: SearchBoxLabels;
};

export function SearchBoxForm({
  locale,
  initialQuery,
  labels,
}: SearchBoxFormProps) {
  const id = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    const input = event.currentTarget.elements.namedItem("q");
    if (!(input instanceof HTMLInputElement)) return;

    const normalized = normalizeSearchQuery(input.value);
    if (!normalized) {
      event.preventDefault();
      input.focus();
      return;
    }

    input.value = normalized;
  }

  return (
    <Form
      role="search"
      action={`/${locale}/search`}
      onSubmit={handleSubmit}
      className="flex w-full min-w-0 items-center"
    >
      <label htmlFor={id} className="sr-only">
        {labels.label}
      </label>
      <Input
        key={initialQuery}
        id={id}
        name="q"
        type="search"
        maxLength={MAX_SEARCH_LENGTH}
        defaultValue={initialQuery}
        placeholder={labels.placeholder}
        className="h-11 min-w-0 flex-1 rounded-l-lg rounded-r-none border-0 bg-card pl-4 text-[15px] text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-white/75 dark:bg-card"
      />
      <Button
        type="submit"
        aria-label={labels.submit}
        className="h-11 min-w-12 shrink-0 rounded-l-none rounded-r-lg border-l border-border bg-card px-3.5 text-primary-text hover:bg-accent hover:text-primary-hover-text focus-visible:ring-3 focus-visible:ring-white/75 dark:hover:bg-muted"
      >
        <SearchIcon className="size-5" aria-hidden="true" />
      </Button>
    </Form>
  );
}

export function SearchBox({ locale, labels }: SearchBoxProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isSearchPage = pathname === `/${locale}/search`;
  const values = searchParams.getAll("q");
  const currentQuery =
    isSearchPage && values.length === 1 ? normalizeSearchQuery(values[0]) : "";

  return (
    <SearchBoxForm
      locale={locale}
      initialQuery={currentQuery}
      labels={labels}
    />
  );
}
