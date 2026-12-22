"use client";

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

export function CartLink({ locale, labels }: CartLinkProps) {
  const { totalQuantity } = useCart();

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
      className="relative inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-lg px-2 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none lg:px-3"
    >
      <span className="relative">
        <ShoppingCartIcon className="size-5" aria-hidden="true" />
        {totalQuantity > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-2 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ffd43b] px-1 text-[10px] leading-none font-bold price text-[#0b2545]"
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
