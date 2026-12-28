"use client";

import { cn } from "cn";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import type { Locale } from "@/lib/i18n/locales";

import {
  getLeadIndex,
  getNextStep,
  SALE_STRIP_IDLE_MS,
  SALE_STRIP_STEP_MS,
  SALE_STRIP_STILL_MAX,
  shouldAutoplaySaleStrip,
} from "../sale-strip-autoplay";
import { SaleCountdown, type SaleCountdownLabels } from "./sale-countdown";

export type SaleStripLead = {
  percent: number;
  endAt: string | null;
};

type SaleStripCarouselProps = {
  locale: Locale;
  heading: string;
  countText: string;
  seeAllLabel: string;
  countdownLabels: SaleCountdownLabels;
  /** Shown while the products stand still: the highest discount and the earliest end. */
  summary: SaleStripLead;
  /** The discount and end of each card, in the same order. */
  leads: SaleStripLead[];
  cards: ReactNode[];
};

/** The left edge of card `index`, measured from the first card. */
function getCardOffset(list: HTMLUListElement, index: number): number {
  const first = list.children[0] as HTMLElement | undefined;
  const card = list.children[index] as HTMLElement | undefined;
  return first && card ? card.offsetLeft - first.offsetLeft : 0;
}

/** The new discount rolls up from below while the old one leaves above. */
function RollingPercent({ value }: { value: number }) {
  const [current, setCurrent] = useState(value);
  const [previous, setPrevious] = useState<number | null>(null);
  if (value !== current) {
    setPrevious(current);
    setCurrent(value);
  }

  return (
    <span className="relative inline-block overflow-hidden text-4xl leading-none font-extrabold price tracking-[-0.03em] text-[#ffd43b] [text-shadow:0_2px_0_rgb(120_0_10/0.35)] sm:text-5xl">
      {previous !== null && (
        <span
          key={`out-${previous}`}
          aria-hidden="true"
          className="countdown-digit-out"
          onAnimationEnd={() => setPrevious(null)}
        >
          -{previous}%
        </span>
      )}
      <span
        key={current}
        className={previous === null ? "block" : "countdown-digit"}
      >
        -{current}%
      </span>
    </span>
  );
}

/**
 * The left side and product row of the home sale banner. With more products than
 * fit, the row slides one card to the left every few seconds and loops, and the
 * discount and countdown follow the product at its left edge. It stops under the
 * pointer, keyboard focus, a swipe or a hidden tab.
 */
export function SaleStripCarousel({
  locale,
  heading,
  countText,
  seeAllLabel,
  countdownLabels,
  summary,
  leads,
  cards,
}: SaleStripCarouselProps) {
  const count = cards.length;
  const moves = count > SALE_STRIP_STILL_MAX;
  const useHorizontalCards = count <= 2;

  const listRef = useRef<HTMLUListElement>(null);
  const lastInteractionRef = useRef(0);
  const [leadIndex, setLeadIndex] = useState(0);
  const [overflows, setOverflows] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(false);

  const lead = moves ? (leads[leadIndex] ?? summary) : summary;
  const loops = moves && overflows;

  // The row moves only when its products are wider than the banner. Measure the box
  // around the row, not the row: a moving row is wider (it runs to the banner edge),
  // so its own width would switch the loop on and off without end at some sizes.
  useEffect(() => {
    const list = listRef.current;
    const frame = list?.parentElement;
    if (!moves || !list || !frame) return;

    const measure = () => {
      const last = list.children[count - 1] as HTMLElement | undefined;
      if (!last) return;
      const width = getCardOffset(list, count - 1) + last.offsetWidth;
      setOverflows(width > frame.clientWidth + 1);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [moves, count]);

  // Whatever brings a card to the left edge, a step or a swipe, makes it the lead.
  useEffect(() => {
    const list = listRef.current;
    if (!moves || !list) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      setLeadIndex(
        getLeadIndex(list.scrollLeft, getCardOffset(list, 1), count),
      );
    };
    const handleScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    list.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      list.removeEventListener("scroll", handleScroll);
      window.cancelAnimationFrame(frame);
    };
  }, [moves, count]);

  useEffect(() => {
    const update = () => setIsPageHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const isPlaying =
    moves &&
    shouldAutoplaySaleStrip({
      overflows,
      isHovered,
      hasFocus,
      isPageHidden,
    });

  useEffect(() => {
    const list = listRef.current;
    if (!isPlaying || !list) return;

    const timer = window.setInterval(() => {
      if (Date.now() - lastInteractionRef.current < SALE_STRIP_IDLE_MS) return;
      const step = getCardOffset(list, 1);
      if (step <= 0) return;

      const { from, to } = getNextStep(list.scrollLeft, step, count);
      if (from !== null) list.scrollLeft = getCardOffset(list, from);
      const reduceMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      list.scrollTo({
        left: getCardOffset(list, to),
        behavior: reduceMotion ? "instant" : "smooth",
      });
    }, SALE_STRIP_STEP_MS);
    return () => window.clearInterval(timer);
  }, [isPlaying, count]);

  const markInteraction = () => {
    lastInteractionRef.current = Date.now();
  };

  const handlePointerEnter = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") setIsHovered(true);
  };

  // Only keyboard focus stops the row, so a mouse click leaves it moving once
  // the pointer leaves.
  const handleFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target.matches(":focus-visible")) setHasFocus(true);
  };

  const handleBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
  };

  const itemClassName = cn(
    "shrink-0 snap-start first:lg:ms-auto",
    useHorizontalCards
      ? count === 1
        ? "w-full sm:w-[320px] lg:w-[300px] xl:w-[330px]"
        : "w-[260px] sm:w-[280px] lg:w-[250px] xl:w-[276px]"
      : "w-[152px] sm:w-[164px] xl:w-[172px]",
  );

  return (
    <div
      className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6"
      onPointerEnter={handlePointerEnter}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
    >
      {/* Left: the lead product's discount, the count, its countdown and the white CTA */}
      <div className="flex min-w-0 flex-col justify-center gap-3 lg:shrink-0">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
          {lead.percent > 0 && <RollingPercent value={lead.percent} />}
          <div className="min-w-0 space-y-1">
            <h2
              id="home-sale-strip-title"
              className="text-lg leading-tight font-extrabold tracking-[-0.015em] text-white sm:text-xl"
            >
              {heading}
            </h2>
            <span className="inline-flex items-center rounded-full bg-[#ffd43b] px-2.5 py-0.5 text-xs font-semibold text-[#5a1800]">
              {countText}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {lead.endAt && (
            <SaleCountdown
              endAt={lead.endAt}
              labels={countdownLabels}
              variant="on-red"
            />
          )}

          <Link
            href={`/${locale}/on-sale`}
            className="group stay-light inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white px-4 text-sm font-bold text-primary-text press-3d hover:bg-[#fff5f5] focus-visible:ring-3 focus-visible:ring-white/80 focus-visible:outline-none sm:min-h-10"
          >
            <span>{seeAllLabel}</span>
            <ArrowRightIcon
              className="size-4 shrink-0 motion-safe:transition-[translate] motion-safe:duration-150 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      {/* Right: the on-sale products, right-aligned while they fit; a moving loop when they do not */}
      <div className="min-w-0 flex-1">
        <ul
          ref={listRef}
          onPointerDown={markInteraction}
          onWheel={markInteraction}
          onTouchStart={markInteraction}
          className={cn(
            "relative flex snap-x snap-mandatory [scrollbar-width:none] items-stretch gap-2.5 overflow-x-auto py-0.5",
            // A moving row runs to the banner edge, which cuts the last card cleanly.
            loops && "-me-4 sm:-me-6",
          )}
        >
          {cards.map((card, index) => (
            <li key={index} className={itemClassName}>
              {card}
            </li>
          ))}
          {/* A second, hidden copy lets the row keep sliding left past the last product. */}
          {loops &&
            cards.map((card, index) => (
              <li
                key={`copy-${index}`}
                className={itemClassName}
                aria-hidden="true"
                inert
              >
                {card}
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}
