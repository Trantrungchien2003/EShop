"use client";

import { useId, useOptimistic, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";

import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

import {
  SORT_OPTIONS,
  toQueryString,
  type CatalogFilters,
  type CatalogScope,
  type SortOption,
} from "../catalog-filters";

export type CatalogSortLabels = {
  label: string;
  newest: string;
  priceAsc: string;
  priceDesc: string;
};

type CatalogSortSelectProps = {
  basePath: string;
  scope: CatalogScope;
  filters: CatalogFilters;
  labels: CatalogSortLabels;
};

function isSortOption(value: string): value is SortOption {
  return SORT_OPTIONS.some((option) => option === value);
}

export function CatalogSortSelect({
  basePath,
  scope,
  filters,
  labels,
}: CatalogSortSelectProps) {
  const id = useId();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedSort, setSelectedSort] = useOptimistic(filters.sort);

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const value = event.target.value;
    if (!isSortOption(value)) return;
    const href =
      basePath + toQueryString({ ...filters, sort: value, page: 1 }, scope);
    startTransition(() => {
      setSelectedSort(value);
      router.push(href);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor={id}
        className="text-sm whitespace-nowrap text-muted-foreground"
      >
        {labels.label}
      </label>
      <NativeSelect
        id={id}
        value={selectedSort}
        onChange={handleChange}
        disabled={isPending}
        aria-busy={isPending}
        className="w-auto [&_select]:h-10 sm:[&_select]:h-8"
      >
        <NativeSelectOption value="newest">{labels.newest}</NativeSelectOption>
        <NativeSelectOption value="priceAsc">
          {labels.priceAsc}
        </NativeSelectOption>
        <NativeSelectOption value="priceDesc">
          {labels.priceDesc}
        </NativeSelectOption>
      </NativeSelect>
    </div>
  );
}
