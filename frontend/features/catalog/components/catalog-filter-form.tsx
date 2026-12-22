import { cn } from "cn";
import { ChevronDownIcon, SlidersHorizontalIcon } from "lucide-react";
import Form from "next/form";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Currency } from "@/lib/format-price";

import {
  countActiveFilters,
  DEFAULT_SORT,
  toQueryString,
  type CatalogFilters,
  type CatalogScope,
} from "../catalog-filters";
import type { CatalogFilterFacets } from "../types";
import { CatalogSubmitButton } from "./catalog-submit-button";

export type CatalogFilterFormLabels = {
  filters: string;
  brand: string;
  connectivity: string;
  paperWidth: string;
  barcodeType: string;
  priceRange: string;
  priceFrom: string;
  priceTo: string;
  applyFilters: string;
  applyingFilters: string;
  clearAll: string;
};

type CatalogFilterFormProps = {
  basePath: string;
  clearHref: string;
  scope: CatalogScope;
  filters: CatalogFilters;
  facets: CatalogFilterFacets;
  currency: Currency;
  labels: CatalogFilterFormLabels;
};

type CheckboxOption = {
  value: string;
  label: string;
  count: number;
};

function CheckboxGroup({
  legend,
  name,
  options,
  selected,
}: {
  legend: string;
  name: string;
  options: readonly CheckboxOption[];
  selected: readonly string[];
}) {
  if (options.length < 2 && selected.length === 0) return null;

  const selectedSet = new Set(selected);

  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1.5 text-sm font-semibold text-foreground">
        {legend}
      </legend>
      <div className="space-y-0.5">
        {options.map((option) => (
          <label
            key={option.value}
            className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-lg px-2 text-sm transition-colors hover:bg-muted/60 motion-reduce:transition-none sm:min-h-8"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <input
                type="checkbox"
                name={name}
                value={option.value}
                defaultChecked={selectedSet.has(option.value)}
                className="size-4 shrink-0 rounded border-input accent-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              />
              <span className="truncate">{option.label}</span>
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              ({option.count})
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function CatalogFilterForm({
  basePath,
  clearHref,
  scope,
  filters,
  facets,
  currency,
  labels,
}: CatalogFilterFormProps) {
  const activeCount = countActiveFilters(filters);
  const queryKey = `${currency}:${toQueryString(filters, scope)}`;

  const brandOptions: CheckboxOption[] = facets.brands.map((brand) => ({
    value: String(brand.id),
    label: brand.name,
    count: brand.count,
  }));
  const connectivityOptions: CheckboxOption[] = facets.connectivity.map(
    (item) => ({
      value: item.value,
      label: item.value,
      count: item.count,
    }),
  );
  const paperWidthOptions: CheckboxOption[] = facets.paperWidth.map((item) => ({
    value: item.value,
    label: item.value,
    count: item.count,
  }));
  const barcodeTypeOptions: CheckboxOption[] = facets.barcodeType.map(
    (item) => ({
      value: item.value,
      label: item.value,
      count: item.count,
    }),
  );

  return (
    <details className="catalog-filter-details group tile-3d">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2.5 text-sm font-semibold select-none focus-visible:rounded-[14px] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <SlidersHorizontalIcon
            className="size-4 text-primary"
            aria-hidden="true"
          />
          <span>{labels.filters}</span>
          {activeCount > 0 && <Badge variant="secondary">{activeCount}</Badge>}
        </span>
        <ChevronDownIcon
          className="size-4 text-muted-foreground transition-[rotate] group-open:rotate-180 motion-reduce:transition-none"
          aria-hidden="true"
        />
      </summary>

      <Form
        key={queryKey}
        action={basePath}
        className="space-y-5 border-t border-border p-4 lg:border-0"
      >
        {"search" in scope && scope.search && (
          <input type="hidden" name="q" value={scope.search} />
        )}
        <input type="hidden" name="currency" value={currency.toLowerCase()} />
        {filters.sort !== DEFAULT_SORT && (
          <input type="hidden" name="sort" value={filters.sort} />
        )}

        <CheckboxGroup
          legend={labels.brand}
          name="brand"
          options={brandOptions}
          selected={filters.brand.map(String)}
        />

        <CheckboxGroup
          legend={labels.connectivity}
          name="connectivity"
          options={connectivityOptions}
          selected={filters.connectivity}
        />

        <CheckboxGroup
          legend={labels.paperWidth}
          name="paperWidth"
          options={paperWidthOptions}
          selected={filters.paperWidth}
        />

        <CheckboxGroup
          legend={labels.barcodeType}
          name="barcodeType"
          options={barcodeTypeOptions}
          selected={filters.barcodeType}
        />

        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-foreground">
            {labels.priceRange} ({currency})
          </legend>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label
                htmlFor="catalog-min-price"
                className="block text-xs text-muted-foreground"
              >
                {labels.priceFrom}
              </label>
              <Input
                id="catalog-min-price"
                name="minPrice"
                type="text"
                inputMode={currency === "USD" ? "decimal" : "numeric"}
                defaultValue={
                  filters.minPrice !== null ? String(filters.minPrice) : ""
                }
                placeholder="0"
                className="h-11 sm:h-9"
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="catalog-max-price"
                className="block text-xs text-muted-foreground"
              >
                {labels.priceTo}
              </label>
              <Input
                id="catalog-max-price"
                name="maxPrice"
                type="text"
                inputMode={currency === "USD" ? "decimal" : "numeric"}
                defaultValue={
                  filters.maxPrice !== null ? String(filters.maxPrice) : ""
                }
                placeholder={currency === "USD" ? "500" : "5.000.000"}
                className="h-11 sm:h-9"
              />
            </div>
          </div>
        </fieldset>

        <div className="space-y-2 pt-1">
          <CatalogSubmitButton
            idleLabel={labels.applyFilters}
            pendingLabel={labels.applyingFilters}
          />
          {activeCount > 0 && (
            <Link
              href={clearHref}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 w-full sm:min-h-9",
              )}
            >
              {labels.clearAll}
            </Link>
          )}
        </div>
      </Form>
    </details>
  );
}
