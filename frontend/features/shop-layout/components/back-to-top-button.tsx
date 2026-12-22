"use client";

import { useSyncExternalStore } from "react";
import { cn } from "cn";
import { ArrowUpIcon } from "lucide-react";

export const BACK_TO_TOP_THRESHOLD = 600;

export function isPastBackToTopThreshold(scrollY: number): boolean {
  return scrollY >= BACK_TO_TOP_THRESHOLD;
}

function subscribeScroll(onStoreChange: () => void): () => void {
  window.addEventListener("scroll", onStoreChange, { passive: true });
  return () => window.removeEventListener("scroll", onStoreChange);
}

function getScrollSnapshot(): boolean {
  return isPastBackToTopThreshold(window.scrollY);
}

function getServerScrollSnapshot(): boolean {
  return false;
}

type BackToTopButtonProps = {
  label: string;
};

/** Round button floating above the contact buttons after scrolling 600px. */
export function BackToTopButton({ label }: BackToTopButtonProps) {
  const isVisible = useSyncExternalStore(
    subscribeScroll,
    getScrollSnapshot,
    getServerScrollSnapshot,
  );

  function handleClick() {
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-hidden={!isVisible}
      tabIndex={isVisible ? 0 : -1}
      onClick={handleClick}
      className={cn(
        "inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-border bg-white text-primary shadow-[0_3px_0_var(--sky-edge),0_12px_20px_-8px_var(--sky-glow)] transition-[opacity,visibility,background-color] duration-200 hover:bg-[#f0f7ff] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none",
        isVisible
          ? "pointer-events-auto visible opacity-100"
          : "pointer-events-none invisible opacity-0",
      )}
    >
      <ArrowUpIcon className="size-5" aria-hidden="true" />
    </button>
  );
}
