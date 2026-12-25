"use client";

import { useEffect, useRef } from "react";
import { ShoppingCartIcon } from "lucide-react";
import Link from "next/link";

import { useCart } from "@/lib/cart/use-cart";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

export type CartLinkLabels = {
  /** Visible on wide screens; the accessible name still comes from the other labels. */
  short: string;
  empty: string;
  singular: string;
  plural: string;
};

type CartLinkProps = {
  locale: Locale;
  labels: CartLinkLabels;
};

/** Acknowledges a product added to the cart: the count pops in, the cart dips. */
function acknowledgeAdd(badge: HTMLElement, icon: SVGSVGElement | null) {
  if (typeof badge.animate !== "function") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
    badge.animate(
      [
        {
          backgroundColor: "#fff5f5",
          boxShadow: "0 0 0 3px rgb(255 255 255 / 0.85)",
        },
        {
          backgroundColor: "#ffffff",
          boxShadow: "0 0 0 3px rgb(255 255 255 / 0)",
        },
      ],
      { duration: 450, easing: "ease-out" },
    );
    return;
  }
  badge.animate(
    [
      { transform: "scale(0.5)", boxShadow: "0 0 0 0 rgb(255 255 255 / 0.85)" },
      { transform: "scale(1)", boxShadow: "0 0 0 10px rgb(255 255 255 / 0)" },
    ],
    { duration: 500, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" },
  );
  icon?.animate(
    [
      { transform: "translateY(0)" },
      { transform: "translateY(2px)", offset: 0.35 },
      { transform: "translateY(0)" },
    ],
    { duration: 380, delay: 60, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
  );
}

export function CartLink({ locale, labels }: CartLinkProps) {
  const { totalQuantity, isLoaded } = useCart();
  const badgeRef = useRef<HTMLSpanElement>(null);
  const iconRef = useRef<SVGSVGElement>(null);
  const previousQuantity = useRef<number | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    const before = previousQuantity.current;
    previousQuantity.current = totalQuantity;
    if (before !== null && totalQuantity > before && badgeRef.current) {
      acknowledgeAdd(badgeRef.current, iconRef.current);
    }
  }, [isLoaded, totalQuantity]);

  const ariaLabel =
    totalQuantity === 0
      ? labels.empty
      : formatTemplate(totalQuantity === 1 ? labels.singular : labels.plural, {
          count: totalQuantity,
        });
  const badgeText = totalQuantity > 99 ? "99+" : String(totalQuantity);

  return (
    <Link
      href={`/${locale}/cart`}
      aria-label={ariaLabel}
      className="relative inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg px-2 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/75 focus-visible:outline-none motion-reduce:transition-none sm:min-h-10 sm:min-w-10 lg:px-2.5"
    >
      <span className="relative">
        <ShoppingCartIcon ref={iconRef} className="size-5" aria-hidden="true" />
        {totalQuantity > 0 && (
          <span
            ref={badgeRef}
            aria-hidden="true"
            className="stay-light pointer-events-none absolute -top-2 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] leading-none font-extrabold price text-primary-text shadow-xs"
          >
            {badgeText}
          </span>
        )}
      </span>
      <span className="hidden lg:inline" aria-hidden="true">
        {labels.short}
      </span>
    </Link>
  );
}
