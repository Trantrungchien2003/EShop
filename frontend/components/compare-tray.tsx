"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PackageIcon,
  ScaleIcon,
  XIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  fetchCompareProducts,
  type CompareProduct,
} from "@/lib/compare/compare-api";
import {
  getCompareHref,
  MAX_COMPARE_ITEMS,
} from "@/lib/compare/compare-storage";
import { useCompare } from "@/lib/compare/use-compare";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

export type CompareTrayLabels = {
  regionLabel: string;
  title: string;
  compareNow: string;
  clearAll: string;
  needTwoHint: string;
  emptySlot: string;
  removeProduct: string;
  removeUnknown: string;
  collapse: string;
};

type CompareTrayProps = {
  locale: Locale;
  labels: CompareTrayLabels;
};

const SLOT_INDICES = Array.from({ length: MAX_COMPARE_ITEMS }, (_, i) => i);

/**
 * Fixed bottom comparison tray mounted once in the shop layout.
 * Leaves the bottom-right corner clear for floating contact and chat buttons,
 * collapses to a compact bar on phones, and hides itself on the compare page.
 */
export function CompareTray({ locale, labels }: CompareTrayProps) {
  const pathname = usePathname();
  const panelId = useId();
  const { ids, isLoaded, remove, clear } = useCompare();
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [productCache, setProductCache] = useState<
    Record<string, CompareProduct>
  >({});
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const requestIdRef = useRef(0);

  const isComparePage =
    pathname === `/${locale}/compare` ||
    pathname.startsWith(`/${locale}/compare/`);
  const isVisible = isLoaded && !isComparePage && ids.length > 0;

  useEffect(() => {
    if (!isVisible) return;

    const controller = new AbortController();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    fetchCompareProducts({ ids, language: locale, signal: controller.signal })
      .then((products) => {
        if (requestId !== requestIdRef.current || controller.signal.aborted) {
          return;
        }
        setProductCache((previous) => {
          const next = { ...previous };
          for (const product of products) {
            next[`${locale}:${product.id}`] = product;
          }
          return next;
        });
      })
      .catch(() => {
        // Keep ids and allow navigation to /compare even if tray preview fails.
      });

    return () => {
      controller.abort();
    };
  }, [isVisible, ids, locale]);

  const closeMobileSheet = useCallback(() => {
    setMobileExpanded(false);
    window.requestAnimationFrame(() => {
      expandButtonRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!mobileExpanded || !isVisible) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMobileSheet();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileExpanded, isVisible, closeMobileSheet]);

  const slotProducts = useMemo(
    () => ids.map((id) => ({ id, product: productCache[`${locale}:${id}`] })),
    [ids, productCache, locale],
  );

  if (!isVisible) {
    return null;
  }

  const compareHref = getCompareHref(locale, ids);
  const canCompare = ids.length >= 2;
  const titleText = formatTemplate(labels.title, { count: ids.length });

  return (
    <aside aria-label={labels.regionLabel}>
      {/* Phone compact bar (< 768px): leaves bottom-right clear for chat & contact buttons. */}
      {!mobileExpanded && (
        <div className="fixed right-[10.5rem] bottom-4 left-3 z-30 sm:right-[11.5rem] sm:bottom-6 sm:left-6 md:hidden">
          <button
            ref={expandButtonRef}
            type="button"
            aria-expanded={false}
            aria-controls={panelId}
            onClick={() => setMobileExpanded(true)}
            className="flex min-h-12 w-full max-w-xs cursor-pointer items-center justify-between gap-2 tile-3d px-3.5 py-2 text-left text-sm font-bold text-foreground transition-colors hover:border-border-strong hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
          >
            <span className="flex min-w-0 items-center gap-2">
              <ScaleIcon
                className="size-4 shrink-0 text-primary-text"
                aria-hidden="true"
              />
              <span className="truncate">{titleText}</span>
            </span>
            <ChevronUpIcon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </button>
        </div>
      )}

      {/* Phone expanded sheet (< 768px). */}
      {mobileExpanded && (
        <div className="md:hidden">
          <div
            aria-hidden="true"
            onClick={closeMobileSheet}
            className="fixed inset-0 z-30 bg-black/35"
          />
          <div
            id={panelId}
            className="fixed inset-x-3 bottom-4 z-40 space-y-3 tile-3d p-3.5 sm:inset-x-6 sm:bottom-6"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="flex min-w-0 items-center gap-2 text-sm font-bold text-foreground">
                <ScaleIcon
                  className="size-4 shrink-0 text-primary-text"
                  aria-hidden="true"
                />
                <span className="truncate">{titleText}</span>
              </p>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    clear();
                    setMobileExpanded(false);
                  }}
                  className="inline-flex min-h-11 cursor-pointer items-center rounded-lg px-2.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                >
                  {labels.clearAll}
                </button>
                <button
                  type="button"
                  aria-expanded={true}
                  aria-controls={panelId}
                  aria-label={labels.collapse}
                  onClick={closeMobileSheet}
                  className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                >
                  <ChevronDownIcon className="size-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <ul className="divide-y divide-border border-y border-border">
              {slotProducts.map(({ id, product }) => (
                <li
                  key={id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <div className="stay-light relative size-10 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-image-well">
                      {product?.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt=""
                          fill
                          sizes="40px"
                          className="object-contain p-1"
                        />
                      ) : (
                        <div
                          className="flex size-full items-center justify-center text-muted-foreground"
                          aria-hidden="true"
                        >
                          <PackageIcon className="size-4 opacity-40" />
                        </div>
                      )}
                    </div>
                    {product ? (
                      <Link
                        href={`/${locale}/products/${product.slug}`}
                        onClick={() => setMobileExpanded(false)}
                        className="line-clamp-2 min-w-0 text-xs leading-snug font-semibold text-foreground hover:text-primary-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {product.name}
                      </Link>
                    ) : (
                      <div className="h-3.5 w-28 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={
                      product
                        ? formatTemplate(labels.removeProduct, {
                            name: product.name,
                          })
                        : labels.removeUnknown
                    }
                    onClick={() => {
                      if (ids.length <= 1) setMobileExpanded(false);
                      remove(id);
                    }}
                    className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                  >
                    <XIcon className="size-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="space-y-1.5">
              {canCompare ? (
                <Link
                  href={compareHref}
                  onClick={() => setMobileExpanded(false)}
                  className="button-sheen inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
                >
                  {labels.compareNow}
                </Link>
              ) : (
                <>
                  <button
                    type="button"
                    disabled
                    className="inline-flex min-h-11 w-full cursor-not-allowed items-center justify-center rounded-xl bg-muted px-4 text-sm font-semibold text-muted-foreground"
                  >
                    {labels.compareNow}
                  </button>
                  <p className="text-center text-xs text-muted-foreground">
                    {labels.needTwoHint}
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Desktop & tablet tray (>= 768px): leaves 11.5rem on right for floating buttons & chat. */}
      <div className="fixed right-[11.5rem] bottom-6 left-6 z-30 hidden max-w-[58rem] md:block">
        <div className="tile-3d p-3 lg:flex lg:items-center lg:gap-3">
          <ul className="grid grid-cols-4 gap-2 lg:min-w-0 lg:flex-1">
            {SLOT_INDICES.map((slotIndex) => {
              const entry = slotProducts[slotIndex];
              if (!entry) {
                return (
                  <li
                    key={`empty-${slotIndex}`}
                    className="flex min-h-14 items-center justify-center rounded-xl border border-dashed border-border bg-muted px-2 text-center text-xs font-medium text-muted-foreground"
                  >
                    <span className="truncate">{labels.emptySlot}</span>
                  </li>
                );
              }

              const { id, product } = entry;
              return (
                <li
                  key={id}
                  className="flex min-h-14 min-w-0 items-center gap-2 rounded-xl border border-border bg-muted py-1.5 pr-1 pl-2"
                >
                  <div className="stay-light relative size-10 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-image-well">
                    {product?.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt=""
                        fill
                        sizes="40px"
                        className="object-contain p-1"
                      />
                    ) : (
                      <div
                        className="flex size-full items-center justify-center text-muted-foreground"
                        aria-hidden="true"
                      >
                        <PackageIcon className="size-4 opacity-40" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {product ? (
                      <Link
                        href={`/${locale}/products/${product.slug}`}
                        className="line-clamp-2 text-xs leading-snug font-semibold text-foreground hover:text-primary-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        {product.name}
                      </Link>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="h-3 w-full animate-pulse rounded bg-muted motion-reduce:animate-none" />
                        <div className="h-3 w-2/3 animate-pulse rounded bg-muted motion-reduce:animate-none" />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-label={
                      product
                        ? formatTemplate(labels.removeProduct, {
                            name: product.name,
                          })
                        : labels.removeUnknown
                    }
                    onClick={() => {
                      if (ids.length <= 1) setMobileExpanded(false);
                      remove(id);
                    }}
                    className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                  >
                    <XIcon className="size-4" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="mt-2.5 flex items-center justify-end gap-2 lg:mt-0 lg:w-44 lg:shrink-0 lg:flex-col lg:items-stretch">
            {canCompare ? (
              <Link
                href={compareHref}
                className="button-sheen inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-white press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                {labels.compareNow}
              </Link>
            ) : (
              <button
                type="button"
                disabled
                title={labels.needTwoHint}
                className="inline-flex min-h-10 cursor-not-allowed items-center justify-center rounded-xl bg-muted px-4 text-sm font-semibold text-muted-foreground"
              >
                {labels.compareNow}
              </button>
            )}

            <button
              type="button"
              onClick={clear}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-border bg-card px-3 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
            >
              {labels.clearAll}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
