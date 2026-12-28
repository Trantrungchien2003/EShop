"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "cn";
import {
  ChevronDownIcon,
  LayoutGridIcon,
  NewspaperIcon,
  PackageSearchIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  CategoryMegaMenu,
  CategoryRailList,
  type CategoryMegaMenuLabels,
} from "@/components/category-mega-menu";
import type { MegaMenuCategory } from "@/lib/catalog/types";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

export type HeaderCategoryMenuLabels = CategoryMegaMenuLabels & {
  buttonLabel: string;
  closeLabel: string;
  orderTracking: string;
  articles: string;
};

type HeaderCategoryMenuProps = {
  categories: readonly MegaMenuCategory[];
  locale: Locale;
  currency: Currency;
  labels: HeaderCategoryMenuLabels;
};

const TRIGGER_CLASS =
  "inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-white/25 bg-white/12 px-2.5 text-sm font-bold text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:outline-none motion-reduce:transition-none sm:min-h-10 sm:px-3";

/** Placeholder rendered inside Suspense before the menu categories stream in. */
export function HeaderCategoryMenuFallback({ label }: { label: string }) {
  return (
    <button type="button" disabled className={cn(TRIGGER_CLASS, "opacity-80")}>
      <LayoutGridIcon className="size-5 shrink-0" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{label}</span>
      <ChevronDownIcon
        className="hidden size-4 shrink-0 sm:block"
        aria-hidden="true"
      />
    </button>
  );
}

/**
 * Header "Danh mục / Categories" trigger.
 * Opens the mega-menu dropdown below the sticky header on desktop and a full-height sheet on phones.
 */
export function HeaderCategoryMenu({
  categories,
  locale,
  currency,
  labels,
}: HeaderCategoryMenuProps) {
  const pathname = usePathname();
  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Storing the pathname closes the menu automatically whenever navigation occurs.
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const isOpen = openPathname === pathname;

  function closeAndRestoreFocus() {
    setOpenPathname(null);
    triggerRef.current?.focus();
  }

  function close() {
    setOpenPathname(null);
  }

  function toggle() {
    setOpenPathname((current) => (current === pathname ? null : pathname));
  }

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpenPathname(null);
        triggerRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    const isMobileSheet = window.innerWidth < 1024;
    const previousOverflow = document.body.style.overflow;
    if (isMobileSheet) {
      document.body.style.overflow = "hidden";
      closeButtonRef.current?.focus();
    }

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (isMobileSheet) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={toggle}
        className={cn(TRIGGER_CLASS, isOpen && "bg-white/18")}
      >
        <LayoutGridIcon className="size-5 shrink-0" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">{labels.buttonLabel}</span>
        <ChevronDownIcon
          className={cn(
            "hidden size-4 shrink-0 transition-[rotate] duration-150 motion-reduce:transition-none sm:block",
            isOpen && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div id={panelId}>
          {/* Desktop mega-menu dropdown anchored flush below the sticky header. */}
          <div className="hidden lg:block">
            <div
              aria-hidden="true"
              onClick={close}
              className="absolute inset-x-0 top-full z-40 h-dvh bg-black/30"
            />
            <div className="absolute inset-x-0 top-full z-50 pt-2">
              <div className="page-width">
                <CategoryMegaMenu
                  categories={categories}
                  locale={locale}
                  currency={currency}
                  labels={labels}
                  mode="dropdown"
                  onNavigate={close}
                />
              </div>
            </div>
          </div>

          {/* Mobile & tablet full-height sheet; tapping any category goes straight to its page. */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label={labels.navLabel}
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div
              aria-hidden="true"
              onClick={closeAndRestoreFocus}
              className="fixed inset-0 bg-black/50"
            />
            <div className="relative z-10 flex h-dvh w-full max-w-sm flex-col bg-card text-foreground shadow-2xl">
              <div className="flex h-14 shrink-0 items-center justify-between bg-primary px-4 text-white">
                <span className="flex items-center gap-2 text-base font-bold">
                  <LayoutGridIcon className="size-5" aria-hidden="true" />
                  {labels.buttonLabel}
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label={labels.closeLabel}
                  onClick={closeAndRestoreFocus}
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none"
                >
                  <XIcon className="size-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3">
                <CategoryRailList
                  categories={categories}
                  locale={locale}
                  activePath={pathname}
                  labels={{
                    navLabel: labels.navLabel,
                    onSale: labels.onSale,
                    bundleBuilder: labels.bundleBuilder,
                    quoteRequest: labels.quoteRequest,
                  }}
                  onNavigate={close}
                />

                <div className="mt-2 border-t border-border pt-2">
                  <Link
                    href={`/${locale}/order-tracking`}
                    onClick={close}
                    className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted/70 hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                  >
                    <PackageSearchIcon
                      className="size-4 shrink-0 text-primary-text"
                      aria-hidden="true"
                    />
                    <span>{labels.orderTracking}</span>
                  </Link>
                  <Link
                    href={`/${locale}/articles`}
                    onClick={close}
                    className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted/70 hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                  >
                    <NewspaperIcon
                      className="size-4 shrink-0 text-primary-text"
                      aria-hidden="true"
                    />
                    <span>{labels.articles}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
