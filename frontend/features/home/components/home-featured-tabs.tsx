"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { cn } from "cn";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import type { ProductCardLabels } from "@/components/product-card";
import { ProductCarousel } from "@/components/product-carousel";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import {
  resolveFeaturedSelection,
  type FeaturedTabGroup,
} from "../featured-tabs";
import { HomeSectionHeading, SEE_ALL_LINK_CLASS } from "./home-section-heading";

type HomeFeaturedTabsProps = {
  locale: Locale;
  currency: Currency;
  heading: string;
  tabs: readonly FeaturedTabGroup[];
  productLabels: ProductCardLabels;
  labels: {
    tabsLabel: string;
    categoryFilterLabel: string;
    allCategories: string;
    seeAll: string;
    carouselPrevious: string;
    carouselNext: string;
  };
};

/**
 * Interactive "Nổi bật / Featured" product tabs block with category filter chips
 * and a horizontal 5-up (desktop) / 2-up (phone) product carousel.
 */
export function HomeFeaturedTabs({
  locale,
  currency,
  heading,
  tabs,
  productLabels,
  labels,
}: HomeFeaturedTabsProps) {
  const baseId = useId();
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );

  const safeIndex = Math.min(activeTabIndex, tabs.length - 1);
  const activeTab = tabs[safeIndex];
  if (!activeTab) return null;

  const { products, seeAllHref } = resolveFeaturedSelection(
    activeTab,
    selectedCategoryId,
    locale,
  );

  function selectTab(nextIndex: number) {
    const wrapped = ((nextIndex % tabs.length) + tabs.length) % tabs.length;
    setActiveTabIndex(wrapped);
    setSelectedCategoryId(null);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let target: number | null = null;
    if (event.key === "ArrowRight") target = (safeIndex + 1) % tabs.length;
    else if (event.key === "ArrowLeft")
      target = (safeIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = tabs.length - 1;
    else return;

    event.preventDefault();
    selectTab(target);
    document.getElementById(`${baseId}-tab-${target}`)?.focus();
  }

  return (
    <section aria-labelledby="home-featured-title" className="pt-10">
      <HomeSectionHeading
        id="home-featured-title"
        title={heading}
        action={
          <Link
            href={seeAllHref}
            className={cn(SEE_ALL_LINK_CLASS, "min-h-11 sm:min-h-9")}
          >
            <span>{labels.seeAll}</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      {/* Primary group tabs: On sale / Best sellers / New arrivals */}
      <div
        role="tablist"
        aria-label={labels.tabsLabel}
        className="mb-3 flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1.5"
      >
        {tabs.map((tab, index) => {
          const isSelected = index === safeIndex;
          return (
            <button
              key={tab.key}
              id={`${baseId}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => selectTab(index)}
              onKeyDown={handleTabKeyDown}
              className={cn(
                "min-h-11 shrink-0 cursor-pointer rounded-xl border px-4 text-sm font-bold whitespace-nowrap transition-[translate,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none sm:min-h-10",
                isSelected
                  ? "translate-y-[3px] border-primary bg-primary text-white shadow-[0_1px_0_var(--sky-deep)]"
                  : tab.key === "onSale"
                    ? "border-border bg-white text-(--sale) shadow-[0_4px_0_var(--sky-edge)] hover:bg-destructive/5"
                    : "border-border bg-white text-foreground shadow-[0_4px_0_var(--sky-edge)] hover:text-primary",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Category narrowing chips */}
      {activeTab.availableCategories.length > 1 && (
        <div
          role="group"
          aria-label={labels.categoryFilterLabel}
          className="mb-3 flex [scrollbar-width:none] gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
        >
          <button
            type="button"
            aria-pressed={selectedCategoryId === null}
            onClick={() => setSelectedCategoryId(null)}
            className={cn(
              "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-8",
              selectedCategoryId === null
                ? "border-primary bg-muted text-primary"
                : "border-border bg-white text-foreground hover:border-[#9cc7f0] hover:text-primary",
            )}
          >
            {labels.allCategories}
          </button>

          {activeTab.availableCategories.map((category) => {
            const isPressed = selectedCategoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={isPressed}
                onClick={() => setSelectedCategoryId(category.id)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-8",
                  isPressed
                    ? "border-primary bg-muted text-primary"
                    : "border-border bg-white text-foreground hover:border-[#9cc7f0] hover:text-primary",
                )}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      )}

      <div
        id={`${baseId}-panel`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${safeIndex}`}
      >
        <ProductCarousel
          key={`${activeTab.key}-${selectedCategoryId ?? "all"}`}
          products={products}
          locale={locale}
          currency={currency}
          labels={productLabels}
          prevLabel={labels.carouselPrevious}
          nextLabel={labels.carouselNext}
          headingLevel="h3"
          desktopVisible={5}
        />
      </div>
    </section>
  );
}
