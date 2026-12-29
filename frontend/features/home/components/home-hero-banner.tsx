"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type AnimationEvent,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "cn";
import {
  ArrowRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PackageIcon,
  TagIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

import { HERO_AUTOPLAY_MS, shouldAutoplay } from "../hero-autoplay";
import type { HeroSlide } from "../hero-slides";
import { HeroStage } from "./hero-stage";
import { SaleCountdown, type SaleCountdownLabels } from "./sale-countdown";

type SlideDirection = "next" | "prev";

/** The slide that is leaving while the chosen one slides in. */
type SlideChange = { from: number; direction: SlideDirection };

type HomeHeroBannerProps = {
  locale: Locale;
  slides: readonly HeroSlide[];
  fallbackTitle: string;
  fallbackDescription: string;
  fallbackShopLabel: string;
  fallbackOnSaleLabel: string;
  labels: {
    tabsLabel: string;
    previousSlide: string;
    nextSlide: string;
  };
  countdownLabels: SaleCountdownLabels;
};

function SlideVisual({
  slide,
  isFirst,
}: {
  slide: Exclude<HeroSlide, { kind: "banner" }>;
  isFirst: boolean;
}) {
  if (slide.kind === "sale") {
    return (
      <div className="relative z-10 flex items-center justify-center px-4 py-4 sm:px-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-4 bg-[radial-gradient(circle_at_50%_50%,rgb(255_255_255/0.34)_0%,rgb(255_255_255/0.12)_38%,transparent_68%)]"
        />
        {slide.image ? (
          <div className="stay-light relative z-10 aspect-square w-36 rounded-xl bg-image-well p-3 shadow-lg sm:w-44 lg:w-48">
            <Image
              src={slide.image.src}
              alt=""
              fill
              preload={isFirst}
              sizes="(min-width: 1024px) 192px, 160px"
              className="rounded-xl object-contain p-3"
            />
            <span
              className="absolute -top-2.5 -left-2.5 rounded-full bg-(--sale) px-2.5 py-1 text-xs leading-none font-extrabold price text-white ring-2 ring-white"
              aria-hidden="true"
            >
              -{slide.percent}%
            </span>
          </div>
        ) : (
          <div
            className="relative z-10 flex size-32 items-center justify-center rounded-xl bg-white/15 text-white"
            aria-hidden="true"
          >
            <TagIcon className="size-12" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative flex flex-col items-center justify-center px-4 py-4 sm:px-6"
      aria-hidden="true"
    >
      {slide.image?.kind === "cutout" ? (
        <div className="relative flex w-44 flex-col items-center sm:w-52 lg:w-56">
          <div className="relative z-10 h-40 sm:h-48 lg:h-52 dark:rounded-2xl dark:bg-image-well dark:p-2">
            <Image
              src={slide.image.src}
              alt=""
              width={slide.image.width}
              height={slide.image.height}
              preload={isFirst}
              sizes="(min-width: 1024px) 224px, 180px"
              className="h-full w-auto object-contain drop-shadow-[0_14px_12px_rgb(0_0_0/0.15)]"
            />
          </div>
        </div>
      ) : slide.image?.kind === "product" ? (
        <div className="stay-light relative aspect-square w-36 overflow-hidden rounded-xl border border-border bg-image-well shadow-sm sm:w-44">
          <Image
            src={slide.image.src}
            alt=""
            fill
            preload={isFirst}
            sizes="(min-width: 1024px) 176px, 150px"
            className="object-contain p-3"
          />
        </div>
      ) : (
        <div className="flex size-32 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <PackageIcon className="size-10 opacity-40" />
        </div>
      )}
    </div>
  );
}

function SlideBody({
  slide,
  isFirst,
  countdownLabels,
  isInteractive,
}: {
  slide: HeroSlide;
  isFirst: boolean;
  countdownLabels: SaleCountdownLabels;
  isInteractive: boolean;
}) {
  if (slide.kind === "banner") {
    const picture = (
      <picture className="relative block h-full min-h-[250px] lg:min-h-[276px]">
        {slide.mobileImageUrl && (
          <source media="(width < 40rem)" srcSet={slide.mobileImageUrl} />
        )}
        <Image
          fill
          unoptimized
          src={slide.imageUrl}
          alt={slide.tabTitle}
          className="object-cover"
          loading={isFirst ? "eager" : "lazy"}
          fetchPriority={isFirst ? "high" : "auto"}
        />
      </picture>
    );
    return slide.linkPath ? (
      <Link
        className="block h-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
        href={slide.linkPath}
        tabIndex={isInteractive ? 0 : -1}
      >
        {picture}
      </Link>
    ) : (
      picture
    );
  }
  if (slide.kind === "sale") {
    return (
      <div className="relative grid h-full min-h-[250px] grid-cols-1 items-center gap-4 overflow-hidden bg-sale-gradient px-5 py-6 text-white sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:px-8 sm:py-7 md:px-16 lg:min-h-[276px]">
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <div className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,rgb(255_255_255/0.06)_0_1px,transparent_1px_14px)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_16%,rgb(255_255_255/0.16),transparent_48%)]" />
        </div>

        <div className="relative z-10 min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-[#ffd43b] px-2.5 py-0.5 text-xs font-extrabold price text-[#5a1800]">
              -{slide.percent}%
            </span>
            <span className="text-xs font-semibold text-white/95">
              {slide.countLabel}
            </span>
          </div>

          <h2 className="text-2xl leading-tight font-extrabold tracking-[-0.02em] text-balance sm:text-3xl">
            {slide.headline}
          </h2>

          {slide.endAt && (
            <SaleCountdown
              endAt={slide.endAt}
              labels={countdownLabels}
              variant="on-red"
            />
          )}

          <div className="pt-1">
            <Link
              href={slide.ctaHref}
              tabIndex={isInteractive ? 0 : -1}
              className="group stay-light inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-white px-5 text-sm font-bold text-primary-text press-3d hover:bg-[#fff5f5] focus-visible:ring-3 focus-visible:ring-white/80 focus-visible:outline-none sm:min-h-10"
            >
              <span>{slide.ctaLabel}</span>
              <ArrowRightIcon
                className="size-4 shrink-0 motion-safe:transition-[translate] motion-safe:duration-150 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        <SlideVisual slide={slide} isFirst={isFirst} />
      </div>
    );
  }

  return (
    <div className="grid h-full min-h-[250px] grid-cols-1 items-center gap-4 bg-[linear-gradient(135deg,var(--card)_0%,var(--muted)_100%)] px-5 py-6 text-foreground sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] sm:px-8 sm:py-7 md:px-16 lg:min-h-[276px]">
      <div className="min-w-0 space-y-3">
        <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
          {slide.countLabel}
        </span>

        <h2 className="text-2xl leading-tight font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-3xl">
          {slide.headline}
        </h2>

        <p className="text-base font-bold price text-primary-text sm:text-lg">
          {slide.priceLabel}
        </p>

        {slide.featuredProductName && (
          <p className="line-clamp-1 text-xs font-medium text-muted-foreground sm:text-sm">
            {slide.featuredProductName}
          </p>
        )}

        <div className="pt-1">
          <Link
            href={slide.ctaHref}
            tabIndex={isInteractive ? 0 : -1}
            className="group button-sheen inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-10"
          >
            <span>{slide.ctaLabel}</span>
            <ArrowRightIcon
              className="size-4 shrink-0 motion-safe:transition-[translate] motion-safe:duration-150 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      <SlideVisual slide={slide} isFirst={isFirst} />
    </div>
  );
}

/**
 * Center hero banner: labelled tabs above a sliding stage (desktop) or a
 * scroll-snap swipe strip (phones). The chosen slide pushes the old one out
 * sideways. Slides move on by themselves every few seconds while nobody is
 * using the banner (pausing on hover, keyboard focus, or a hidden tab).
 */
export function HomeHeroBanner({
  locale,
  slides,
  fallbackTitle,
  fallbackDescription,
  fallbackShopLabel,
  fallbackOnSaleLabel,
  labels,
  countdownLabels,
}: HomeHeroBannerProps) {
  const baseId = useId();
  const [activeIndex, setActiveIndex] = useState(0);
  const [change, setChange] = useState<SlideChange | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [isPageHidden, setIsPageHidden] = useState(false);
  const mobileTrackRef = useRef<HTMLDivElement>(null);
  const tabListRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(activeIndex, Math.max(slides.length - 1, 0));

  function goToSlide(
    nextIndex: number,
    direction: SlideDirection = nextIndex < safeIndex ? "prev" : "next",
  ) {
    const wrapped =
      ((nextIndex % slides.length) + slides.length) % slides.length;
    if (wrapped !== safeIndex) setChange({ from: safeIndex, direction });
    setActiveIndex(wrapped);

    const track = mobileTrackRef.current;
    if (track && track.offsetWidth > 0) {
      const reducedMotion = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      track.scrollTo({
        left: wrapped * track.clientWidth,
        behavior: reducedMotion ? "instant" : "smooth",
      });
    }
  }

  const isPlaying = shouldAutoplay({
    slideCount: slides.length,
    isHovered,
    hasFocus,
    isPageHidden,
  });

  const advance = useEffectEvent(() => {
    goToSlide(safeIndex + 1, "next");
  });

  // Any change of slide, by hand or by the timer, starts the wait again.
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(advance, HERO_AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [isPlaying, activeIndex]);

  // With many categories the tabs do not all fit, so the row follows the selected one.
  useEffect(() => {
    const list = tabListRef.current;
    const tab = list?.children[safeIndex];
    if (!list || !(tab instanceof HTMLElement)) return;
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    list.scrollTo?.({
      left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  }, [safeIndex]);

  useEffect(() => {
    const update = () => setIsPageHidden(document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  if (slides.length === 0) {
    return (
      <div className="relative flex-1 overflow-hidden tile-3d bg-[linear-gradient(135deg,var(--card)_0%,var(--muted)_100%)]">
        <div className="grid items-stretch sm:grid-cols-2 lg:min-h-[300px]">
          <div className="relative z-10 flex flex-col justify-center gap-4 px-5 py-6 sm:px-7">
            <h2 className="text-2xl leading-[1.15] font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-3xl">
              {fallbackTitle}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {fallbackDescription}
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                href={`/${locale}/search`}
                className="button-sheen inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:min-h-10"
              >
                {fallbackShopLabel}
              </Link>
              <Link
                href={`/${locale}/on-sale`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-primary/40 bg-card px-5 text-sm font-bold text-primary-text transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10"
              >
                {fallbackOnSaleLabel}
              </Link>
            </div>
          </div>
          <div className="dark:m-3 dark:rounded-2xl dark:bg-image-well">
            <HeroStage />
          </div>
        </div>
      </div>
    );
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    let target: number | null = null;
    let direction: SlideDirection | undefined;
    if (event.key === "ArrowRight") {
      target = (safeIndex + 1) % slides.length;
      direction = "next";
    } else if (event.key === "ArrowLeft") {
      target = (safeIndex - 1 + slides.length) % slides.length;
      direction = "prev";
    } else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = slides.length - 1;
    else return;

    event.preventDefault();
    goToSlide(target, direction);
    document.getElementById(`${baseId}-tab-${target}`)?.focus();
  }

  // Once the new slide has arrived, drop the animation so that nothing replays
  // when Next.js shows the kept home page again.
  function handleSlideArrived(event: AnimationEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) setChange(null);
  }

  function handlePointerEnter(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse") setIsHovered(true);
  }

  // Only keyboard focus pauses: a mouse click on an arrow must not stop the slides.
  function handleFocus(event: FocusEvent<HTMLDivElement>) {
    if (event.target.matches(":focus-visible")) setHasFocus(true);
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
  }

  function handleMobileScroll() {
    const track = mobileTrackRef.current;
    if (!track || track.clientWidth <= 0) return;
    const snapped = Math.round(track.scrollLeft / track.clientWidth);
    if (snapped >= 0 && snapped < slides.length && snapped !== safeIndex) {
      setActiveIndex(snapped);
    }
  }

  return (
    <div
      onPointerEnter={handlePointerEnter}
      onPointerLeave={() => setIsHovered(false)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      className="hero-banner flex flex-1 flex-col overflow-hidden tile-3d"
    >
      {/* Labelled tabs above the slide area. */}
      <div
        ref={tabListRef}
        role="tablist"
        aria-label={labels.tabsLabel}
        className="relative flex [scrollbar-width:none] divide-x divide-border overflow-x-auto border-b border-border bg-card"
      >
        {slides.map((slide, index) => {
          const isSelected = index === safeIndex;
          return (
            <button
              key={slide.id}
              id={`${baseId}-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${index}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => goToSlide(index)}
              onKeyDown={handleTabKeyDown}
              className={cn(
                "relative flex min-h-12 min-w-[132px] shrink-0 grow cursor-pointer flex-col items-center justify-center gap-0.5 px-2.5 py-2 text-center transition-colors focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset motion-reduce:transition-none",
                isSelected
                  ? "bg-accent text-primary-text"
                  : "bg-card text-foreground hover:bg-muted",
              )}
            >
              <span className="line-clamp-1 text-xs leading-tight font-bold">
                {slide.tabTitle}
              </span>
              <span
                className={cn(
                  "line-clamp-1 text-[11px] leading-tight font-semibold price",
                  slide.kind === "sale"
                    ? "text-sale-text"
                    : isSelected
                      ? "text-primary-text"
                      : "text-muted-foreground",
                )}
              >
                {slide.tabSubtitle}
              </span>
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] bg-primary"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Slide viewport: sliding stage on md+, scroll-snap swipe on phones. */}
      <div className="relative flex-1">
        {/* Desktop & tablet sliding stage */}
        <div
          aria-live={isPlaying ? "off" : "polite"}
          className="relative hidden h-full overflow-hidden md:grid"
        >
          {slides.map((slide, index) => {
            const isSelected = index === safeIndex;
            const isLeaving = !isSelected && change?.from === index;
            const slideState = !change
              ? undefined
              : isSelected
                ? "in"
                : isLeaving
                  ? "out"
                  : undefined;
            return (
              <div
                key={slide.id}
                id={`${baseId}-panel-${index}`}
                role="tabpanel"
                aria-labelledby={`${baseId}-tab-${index}`}
                aria-hidden={!isSelected}
                data-slide={slideState}
                data-dir={slideState && change?.direction}
                onAnimationEnd={isSelected ? handleSlideArrived : undefined}
                className={cn(
                  "hero-slide col-start-1 row-start-1 h-full",
                  isSelected
                    ? "visible z-10"
                    : isLeaving
                      ? "pointer-events-none visible z-0"
                      : "pointer-events-none invisible z-0",
                )}
              >
                <SlideBody
                  slide={slide}
                  isFirst={index === 0}
                  countdownLabels={countdownLabels}
                  isInteractive={isSelected}
                />
              </div>
            );
          })}
        </div>

        {/* Phone swipe carousel with scroll-snap */}
        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          className="flex h-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto md:hidden"
        >
          {slides.map((slide, index) => (
            <div key={slide.id} className="w-full shrink-0 snap-center">
              <SlideBody
                slide={slide}
                isFirst={index === 0}
                countdownLabels={countdownLabels}
                isInteractive={index === safeIndex}
              />
            </div>
          ))}
        </div>

        {slides.length > 1 && (
          <>
            <button
              type="button"
              data-side="prev"
              aria-label={labels.previousSlide}
              onClick={() => goToSlide(safeIndex - 1, "prev")}
              className="hero-banner-arrow absolute top-1/2 left-2.5 z-20 hidden size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-sm hover:bg-card hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:inline-flex"
            >
              <ChevronLeftIcon className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-side="next"
              aria-label={labels.nextSlide}
              onClick={() => goToSlide(safeIndex + 1, "next")}
              className="hero-banner-arrow absolute top-1/2 right-2.5 z-20 hidden size-10 cursor-pointer items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-sm hover:bg-card hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none md:inline-flex"
            >
              <ChevronRightIcon className="size-5" aria-hidden="true" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
