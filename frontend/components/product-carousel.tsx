"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { ProductCard, type ProductCardLabels } from "@/components/product-card";
import type { CatalogProduct } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

const CAROUSEL_IMAGE_SIZES =
  "(min-width: 1280px) 260px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw";

export type ProductCarouselTrailingItem = {
  key: string;
  content: ReactNode;
};

type ProductCarouselProps = {
  products: readonly CatalogProduct[];
  trailingItems?: readonly ProductCarouselTrailingItem[];
  locale: Locale;
  currency: Currency;
  labels: ProductCardLabels;
  prevLabel: string;
  nextLabel: string;
  headingLevel?: "h2" | "h3";
  desktopVisible?: 4 | 5;
  className?: string;
};

/**
 * Horizontal product row with CSS scroll-snap and prev/next buttons.
 * Shows 2 cards on phones and 4 or 5 on desktop, with equal card heights.
 */
export function ProductCarousel({
  products,
  trailingItems,
  locale,
  currency,
  labels,
  prevLabel,
  nextLabel,
  headingLevel = "h3",
  desktopVisible = 5,
  className,
}: ProductCarouselProps) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [scrollState, setScrollState] = useState({
    canPrev: false,
    canNext: false,
  });

  const updateScrollState = useCallback(() => {
    const element = trackRef.current;
    if (!element) return;
    const maxScrollLeft = element.scrollWidth - element.clientWidth;
    const canPrev = element.scrollLeft > 4;
    const canNext = maxScrollLeft - element.scrollLeft > 4;
    setScrollState((previous) =>
      previous.canPrev === canPrev && previous.canNext === canNext
        ? previous
        : { canPrev, canNext },
    );
  }, []);

  const totalItemCount = products.length + (trailingItems?.length ?? 0);

  useEffect(() => {
    const element = trackRef.current;
    if (!element) return;

    const frame = window.requestAnimationFrame(updateScrollState);
    const observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(updateScrollState)
        : null;
    observer?.observe(element);

    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [totalItemCount, updateScrollState]);

  function scrollByDirection(direction: -1 | 1) {
    const element = trackRef.current;
    if (!element) return;
    const step = Math.max(element.clientWidth * 0.82, 240);
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    element.scrollBy({
      left: direction * step,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  }

  const itemWidthClass =
    desktopVisible === 4
      ? "w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-2rem)/3)] xl:w-[calc((100%-3rem)/4)]"
      : "w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)]";

  const showControls = scrollState.canPrev || scrollState.canNext;

  return (
    <div className={cn("relative min-w-0", className)}>
      <ul
        ref={trackRef}
        onScroll={updateScrollState}
        className="flex snap-x snap-mandatory [scrollbar-width:none] items-stretch gap-3 overflow-x-auto px-0.5 pt-1 pb-2.5 sm:gap-4"
      >
        {products.map((product) => (
          <li
            key={product.id}
            className={cn("grid shrink-0 snap-start", itemWidthClass)}
          >
            <ProductCard
              product={product}
              locale={locale}
              currency={currency}
              labels={labels}
              headingLevel={headingLevel}
              imageSizes={CAROUSEL_IMAGE_SIZES}
            />
          </li>
        ))}
        {trailingItems?.map((item) => (
          <li
            key={item.key}
            className={cn("grid shrink-0 snap-start", itemWidthClass)}
          >
            {item.content}
          </li>
        ))}
      </ul>

      {showControls && (
        <>
          <button
            type="button"
            aria-label={prevLabel}
            disabled={!scrollState.canPrev}
            onClick={() => scrollByDirection(-1)}
            className={cn(
              "absolute top-1/2 left-1.5 z-20 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-md transition-[opacity,background-color] hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-0 motion-reduce:transition-none sm:inline-flex dark:bg-card dark:hover:bg-muted",
            )}
          >
            <ChevronLeftIcon className="size-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={nextLabel}
            disabled={!scrollState.canNext}
            onClick={() => scrollByDirection(1)}
            className={cn(
              "absolute top-1/2 right-1.5 z-20 hidden size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-md transition-[opacity,background-color] hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-0 motion-reduce:transition-none sm:inline-flex dark:bg-card dark:hover:bg-muted",
            )}
          >
            <ChevronRightIcon className="size-5" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
