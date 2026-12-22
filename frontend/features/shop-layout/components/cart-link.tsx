"use client";

import { cn } from "cn";
import { ShoppingCartIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { useCart } from "@/lib/cart/use-cart";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

export type CartLinkLabels = {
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
      className={cn(
        buttonVariants({ variant: "ghost" }),
        "relative size-10 shrink-0 p-0 sm:size-8",
      )}
    >
      <ShoppingCartIcon className="size-5 sm:size-4" aria-hidden="true" />
      {totalQuantity > 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0.5 right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] leading-none font-semibold text-primary-foreground sm:-top-0.5 sm:-right-0.5"
        >
          {badgeText}
        </span>
      )}
    </Link>
  );
}
