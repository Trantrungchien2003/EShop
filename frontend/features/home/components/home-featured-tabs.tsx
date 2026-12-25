"use client";

import {
  useId,
  useState,
  type AnimationEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "cn";
import { ArrowRightIcon, FlameIcon, SparklesIcon, TagIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import type { ProductCardLabels } from "@/components/product-card";
import {
  ProductCarousel,
  type ProductCarouselTrailingItem,
} from "@/components/product-carousel";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

import {
  FEATURED_ROW_SLOTS,
  resolveFeaturedSelection,
  selectFillerCategories,
  type FeaturedCategoryCard,
  type FeaturedTabGroup,
  type FeaturedTabKey,
} from "../featured-tabs";
import { formatProductCount } from "../home-helpers";
import {
  HomeSectionHeading,
  SEE_ALL_ARROW_CLASS,
  SEE_ALL_LINK_CLASS,
} from "./home-section-heading";

type HomeFeaturedTabsProps = {
  locale: Locale;
  currency: Currency;
  heading: string;
  tabs: readonly FeaturedTabGroup[];
  categoryCards: readonly FeaturedCategoryCard[];
  productLabels: ProductCardLabels;
  labels: {
    tabsLabel: string;
    categoryFilterLabel: string;
    allCategories: string;
    seeAll: string;
    exploreCategoryBadge: string;
    exploreCategoryAction: string;
    countSingular: string;
    countPlural: string;
    carouselPrevious: string;
    carouselNext: string;
  };
};

const MAPLE_LEAF_PATH =
  "M12 2l2.1 2.7 3.5-1.5-1.1 3.3 2.8 1.5-3.4 1.1.3 2.4-2.9-1.6-1.3 2-1.3-2-2.9 1.6.3-2.4-3.4-1.1 2.8-1.5-1.1-3.3 3.5 1.5z";

const TAB_ICONS: Record<FeaturedTabKey, typeof TagIcon> = {
  onSale: TagIcon,
  bestSellers: FlameIcon,
  newest: SparklesIcon,
};

function CategoryDiscoveryCard({
  category,
  badgeLabel,
  actionLabel,
}: {
  category: FeaturedCategoryCard;
  badgeLabel: string;
  actionLabel: string;
}) {
  return (
    <Link
      href={category.href}
      className="group relative flex h-full flex-col overflow-hidden tile-3d transition-[border-color,box-shadow,translate] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/30 hover:shadow-[0_12px_26px_-12px_rgb(15_41_66/0.16),0_4px_10px_-6px_rgb(15_41_66/0.08)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none dark:hover:border-primary-text/30 dark:hover:shadow-[0_12px_28px_-12px_rgb(215_0_24/0.34),0_0_0_1px_rgb(255_92_106/0.14)]"
    >
      <div className="stay-light relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[linear-gradient(180deg,#fff9f9_0%,#ffffff_100%)] p-4 pt-9 sm:p-5 sm:pt-10">
        <span className="absolute top-2.5 left-2.5 z-10 max-w-[calc(100%-1.25rem)] truncate rounded-full bg-[#fff0f1] px-2.5 py-0.5 text-[11px] font-bold text-primary-text">
          {badgeLabel}
        </span>

        {category.visual?.kind === "cutout" ? (
          <Image
            src={category.visual.src}
            alt=""
            width={category.visual.width}
            height={category.visual.height}
            sizes="(min-width: 1280px) 220px, (min-width: 640px) 30vw, 45vw"
            className="h-auto max-h-full w-auto max-w-full object-contain drop-shadow-[0_12px_10px_rgb(0_0_0/0.14)] motion-safe:transition-[scale] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.04]"
          />
        ) : category.visual?.kind === "product" ? (
          <Image
            src={category.visual.src}
            alt=""
            fill
            sizes="(min-width: 1280px) 220px, (min-width: 640px) 30vw, 45vw"
            className="object-contain p-4 pt-9 motion-safe:transition-[scale] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.04] sm:p-5 sm:pt-10"
          />
        ) : (
          <CategoryIcon
            slug={category.enSlug || category.slug}
            className="size-12 text-primary-text/40"
          />
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 border-t border-border bg-card p-3 sm:p-4">
        <h3 className="line-clamp-2 min-h-[2.6em] text-sm leading-snug font-bold text-card-foreground transition-colors group-hover:text-primary-text motion-reduce:transition-none sm:text-[15px]">
          {category.name}
        </h3>
        <p className="text-xs font-medium text-muted-foreground">
          {category.countLabel}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/80 bg-card px-3 py-2.5 text-sm font-bold text-primary-text sm:px-4">
        <span>{actionLabel}</span>
        <ArrowRightIcon
          className="size-4 shrink-0 transition-[translate] duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}

/**
 * Interactive "Nổi bật / Featured" product tabs block:
 * - Left Brand Red promo panel on desktop (>= 1024px) matching the row height.
 * - Real product cards on the right, filling empty slots with real category
 *   discovery cards when the active tab has fewer than 4 items.
 * - Gentle 200ms fade-in when switching tabs or category chips (reduced-motion safe).
 */
export function HomeFeaturedTabs({
  locale,
  currency,
  heading,
  tabs,
  categoryCards,
  productLabels,
  labels,
}: HomeFeaturedTabsProps) {
  const baseId = useId();
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );
  const [isEntering, setIsEntering] = useState(false);
  const [panelVersion, setPanelVersion] = useState(0);

  const safeIndex = Math.min(activeTabIndex, tabs.length - 1);
  const activeTab = tabs[safeIndex];
  if (!activeTab) return null;

  const { products, seeAllHref } = resolveFeaturedSelection(
    activeTab,
    selectedCategoryId,
    locale,
  );

  const representedCategoryIds = new Set(
    activeTab.availableCategories.map((category) => category.id),
  );
  const fillerCategories = selectFillerCategories({
    productCount: products.length,
    categories: categoryCards,
    targetSlots: FEATURED_ROW_SLOTS,
    excludedCategoryId: selectedCategoryId,
    representedCategoryIds,
  });

  const trailingItems: ProductCarouselTrailingItem[] = fillerCategories.map(
    (category) => ({
      key: `explore-category-${category.id}`,
      content: (
        <CategoryDiscoveryCard
          category={category}
          badgeLabel={labels.exploreCategoryBadge}
          actionLabel={labels.exploreCategoryAction}
        />
      ),
    }),
  );

  const TabIcon = TAB_ICONS[activeTab.key];
  const isOnSale = activeTab.key === "onSale";
  const visibleCountLabel = formatProductCount(
    products.length,
    labels.countSingular,
    labels.countPlural,
  );

  function selectTab(nextIndex: number) {
    const wrapped = ((nextIndex % tabs.length) + tabs.length) % tabs.length;
    if (wrapped === safeIndex && selectedCategoryId === null) return;
    setActiveTabIndex(wrapped);
    setSelectedCategoryId(null);
    setPanelVersion((version) => version + 1);
    setIsEntering(true);
  }

  function selectCategory(nextCategoryId: number | null) {
    if (nextCategoryId === selectedCategoryId) return;
    setSelectedCategoryId(nextCategoryId);
    setPanelVersion((version) => version + 1);
    setIsEntering(true);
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

  function handlePanelEntered(event: AnimationEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) setIsEntering(false);
  }

  return (
    <section aria-labelledby="home-featured-title" className="pt-10">
      <HomeSectionHeading
        id="home-featured-title"
        title={heading}
        action={
          <Link href={seeAllHref} className={SEE_ALL_LINK_CLASS}>
            <span>{labels.seeAll}</span>
            <ArrowRightIcon
              className={SEE_ALL_ARROW_CLASS}
              aria-hidden="true"
            />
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
                "min-h-11 shrink-0 cursor-pointer rounded-xl border px-4 text-sm font-bold whitespace-nowrap transition-[border-color,background-color,color,box-shadow,translate] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-safe:active:translate-y-px motion-reduce:transition-none sm:min-h-10",
                isSelected
                  ? "border-primary bg-primary text-white shadow-[0_6px_16px_-8px_rgb(215_0_24/0.55)]"
                  : tab.key === "onSale"
                    ? "border-primary/30 bg-accent text-primary-text hover:border-primary/55 hover:bg-primary/10 hover:text-primary-hover-text active:bg-primary/15 active:text-primary-hover-text dark:border-primary-text/35 dark:hover:border-primary-text/60 dark:hover:bg-primary/20"
                    : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-accent hover:text-primary-text active:bg-primary/15 active:text-primary-hover-text dark:hover:border-primary-text/45 dark:active:bg-primary/25",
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
            onClick={() => selectCategory(null)}
            className={cn(
              "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-[border-color,background-color,color,translate] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-safe:active:translate-y-px motion-reduce:transition-none sm:min-h-8",
              selectedCategoryId === null
                ? "border-primary bg-accent text-primary-text shadow-2xs dark:border-primary-text/65 dark:bg-primary/20"
                : "border-border bg-card text-foreground shadow-2xs hover:border-primary/40 hover:bg-accent hover:text-primary-text active:border-primary/60 active:bg-primary/15 active:text-primary-hover-text dark:hover:border-primary-text/45 dark:active:bg-primary/25",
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
                onClick={() => selectCategory(category.id)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-[border-color,background-color,color,translate] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-safe:active:translate-y-px motion-reduce:transition-none sm:min-h-8",
                  isPressed
                    ? "border-primary bg-accent text-primary-text shadow-2xs dark:border-primary-text/65 dark:bg-primary/20"
                    : "border-border bg-card text-foreground shadow-2xs hover:border-primary/40 hover:bg-accent hover:text-primary-text active:border-primary/60 active:bg-primary/15 active:text-primary-hover-text dark:hover:border-primary-text/45 dark:active:bg-primary/25",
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
        <div
          key={panelVersion}
          data-enter={isEntering ? "" : undefined}
          onAnimationEnd={handlePanelEntered}
          className="featured-tab-panel grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-stretch xl:grid-cols-[260px_minmax(0,1fr)]"
        >
          {/* Left promo panel on desktop (>= 1024px), matching the product row height */}
          {/* The on-sale tab takes the promotion colours; the others stay Brand Red. */}
          <div
            className={cn(
              "relative hidden flex-col justify-between overflow-hidden rounded-xl p-5 text-white shadow-xs lg:mt-1 lg:mb-2.5 lg:flex",
              isOnSale
                ? "bg-sale-gradient"
                : "bg-[linear-gradient(155deg,#d70018_0%,#b80014_58%,#9e0012_100%)]",
            )}
          >
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              aria-hidden="true"
            >
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_12%,rgb(255_255_255/0.16),transparent_52%)]" />
              <svg
                viewBox="0 0 24 24"
                className={cn(
                  "absolute -right-5 -bottom-4 size-32 -rotate-12",
                  isOnSale ? "text-[#ffd43b]/[0.16]" : "text-white/[0.09]",
                )}
                fill="currentColor"
              >
                <path d={MAPLE_LEAF_PATH} />
              </svg>
              <svg
                viewBox="0 0 24 24"
                className={cn(
                  "absolute top-20 -right-2 size-16 rotate-24",
                  isOnSale ? "text-[#ffd43b]/[0.14]" : "text-white/[0.07]",
                )}
                fill="currentColor"
              >
                <path d={MAPLE_LEAF_PATH} />
              </svg>
            </div>

            <div className="relative z-10 space-y-3">
              <span
                className="inline-flex size-10 items-center justify-center rounded-xl bg-black/20 text-white"
                aria-hidden="true"
              >
                <TabIcon className="size-5" />
              </span>

              <div className="space-y-1.5">
                <p className="text-xl leading-snug font-extrabold tracking-[-0.015em] text-white">
                  {activeTab.label}
                </p>
                <p className="text-sm leading-relaxed text-white/90">
                  {activeTab.promoText}
                </p>
              </div>
            </div>

            <div className="relative z-10 mt-6 space-y-3">
              <span className="inline-flex items-center rounded-full bg-black/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                {visibleCountLabel}
              </span>

              <Link
                href={seeAllHref}
                className="group stay-light inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold text-primary-text press-3d hover:bg-[#fff5f5] focus-visible:ring-3 focus-visible:ring-white/80 focus-visible:outline-none"
              >
                <span>{labels.seeAll}</span>
                <ArrowRightIcon
                  className={SEE_ALL_ARROW_CLASS}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <ProductCarousel
            key={`${activeTab.key}-${selectedCategoryId ?? "all"}`}
            products={products}
            trailingItems={trailingItems}
            locale={locale}
            currency={currency}
            labels={productLabels}
            prevLabel={labels.carouselPrevious}
            nextLabel={labels.carouselNext}
            headingLevel="h3"
            desktopVisible={4}
          />
        </div>
      </div>
    </section>
  );
}
