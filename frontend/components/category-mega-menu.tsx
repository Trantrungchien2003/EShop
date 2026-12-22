"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { cn } from "cn";
import {
  ArrowRightIcon,
  BoxesIcon,
  ChevronRightIcon,
  FileTextIcon,
  PackageIcon,
  TagIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { getDisplayPrice } from "@/lib/catalog/display-price";
import type { MegaMenuCategory } from "@/lib/catalog/types";
import { formatPrice, type Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";

const FLYOUT_CLOSE_DELAY_MS = 150;

export type CategoryMegaMenuLabels = {
  navLabel: string;
  onSale: string;
  bundleBuilder: string;
  quoteRequest: string;
  quickFilters: string;
  brands: string;
  featured: string;
  viewAll: string;
  quoteOnly: string;
  originalPrice: string;
};

type CategoryMegaMenuProps = {
  categories: readonly MegaMenuCategory[];
  locale: Locale;
  currency: Currency;
  labels: CategoryMegaMenuLabels;
  /**
   * "rail": Home hero left 220px column whose flyout overlays center+right columns.
   * "dropdown": Header mega menu panel with left rail and right flyout side-by-side.
   */
  mode: "rail" | "dropdown";
  onNavigate?: () => void;
  className?: string;
};

function FlyoutPanelContent({
  category,
  locale,
  currency,
  labels,
  onNavigate,
}: {
  category: MegaMenuCategory;
  locale: Locale;
  currency: Currency;
  labels: CategoryMegaMenuLabels;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
            <CategoryIcon slug={category.enSlug || category.slug} />
          </span>
          <p className="truncate text-base font-extrabold text-foreground">
            {category.name}
          </p>
        </div>
        <Link
          href={`/${locale}/categories/${category.slug}`}
          onClick={onNavigate}
          className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-sm font-semibold text-primary transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
        >
          <span>{labels.viewAll}</span>
          <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      </div>

      {(category.quickFilters.length > 0 || category.brands.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {category.quickFilters.length > 0 && (
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                {labels.quickFilters}
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {category.quickFilters.map((chip) => (
                  <li key={`${chip.param}-${chip.value}`}>
                    <Link
                      href={chip.href}
                      onClick={onNavigate}
                      className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border bg-muted/55 px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                    >
                      <span>{chip.value}</span>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        ({chip.count})
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {category.brands.length > 0 && (
            <div className="min-w-0 space-y-2">
              <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                {labels.brands}
              </p>
              <ul className="flex flex-wrap gap-1.5">
                {category.brands.map((brand) => (
                  <li key={brand.id}>
                    <Link
                      href={brand.href}
                      onClick={onNavigate}
                      className="inline-flex min-h-8 items-center gap-1 rounded-full border border-border bg-white px-3 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                    >
                      <span>{brand.name}</span>
                      <span className="text-[11px] font-medium text-muted-foreground">
                        ({brand.count})
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {category.featuredProducts.length > 0 && (
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            {labels.featured}
          </p>
          <ul className="grid grid-cols-2 gap-2 xl:grid-cols-3">
            {category.featuredProducts.map((product) => {
              const price = getDisplayPrice(product, currency);
              return (
                <li key={product.id} className="min-w-0">
                  <Link
                    href={`/${locale}/products/${product.slug}`}
                    onClick={onNavigate}
                    className="group flex h-full items-center gap-2.5 rounded-xl border border-transparent bg-[#f7fbff] p-2 transition-colors hover:border-border hover:bg-[#eef6ff] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none"
                  >
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-lg border border-border/70 bg-white">
                      {product.imageUrl ? (
                        <Image
                          src={product.imageUrl}
                          alt=""
                          fill
                          sizes="48px"
                          className="object-contain p-1"
                        />
                      ) : (
                        <div
                          className="flex size-full items-center justify-center text-muted-foreground"
                          aria-hidden="true"
                        >
                          <PackageIcon className="size-5 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="line-clamp-2 text-xs leading-snug font-medium text-foreground group-hover:text-primary">
                        {product.name}
                      </p>
                      {price.kind === "quote" ? (
                        <p className="text-xs font-semibold text-primary">
                          {labels.quoteOnly}
                        </p>
                      ) : price.kind === "sale" ? (
                        <p className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-xs font-bold price text-(--sale)">
                          <span>{formatPrice(price.price, currency)}</span>
                          <span className="text-[11px] font-normal text-muted-foreground line-through">
                            <span className="sr-only">
                              {labels.originalPrice}{" "}
                            </span>
                            {formatPrice(price.original, currency)}
                          </span>
                          <span className="rounded bg-(--sale) px-1 py-0.5 text-[10px] leading-none text-white">
                            -{price.percent}%
                          </span>
                        </p>
                      ) : (
                        <p className="text-xs font-bold price text-foreground">
                          {formatPrice(price.price, currency)}
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Interactive category rail + flyout panel shared by the Home hero and Header dropdown.
 * On touch devices each category row remains a plain link without intercepting taps.
 */
export function CategoryMegaMenu({
  categories,
  locale,
  currency,
  labels,
  mode,
  onNavigate,
  className,
}: CategoryMegaMenuProps) {
  const baseId = useId();
  const [activeId, setActiveId] = useState<number | null>(() =>
    mode === "dropdown" ? (categories[0]?.id ?? null) : null,
  );
  const closeTimerRef = useRef<number | null>(null);
  const railLinksRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const flyoutRef = useRef<HTMLDivElement>(null);

  const activeCategory =
    categories.find((category) => category.id === activeId) ?? null;

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  function cancelClose() {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  function scheduleClose() {
    if (mode === "dropdown") return;
    cancelClose();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveId(null);
      closeTimerRef.current = null;
    }, FLYOUT_CLOSE_DELAY_MS);
  }

  function handleCategoryPointerEnter(
    event: PointerEvent<HTMLAnchorElement>,
    categoryId: number,
  ) {
    if (event.pointerType !== "mouse") return;
    cancelClose();
    setActiveId(categoryId);
  }

  function handleContainerBlur(event: FocusEvent<HTMLDivElement>) {
    if (mode === "dropdown") return;
    if (!event.currentTarget.contains(event.relatedTarget)) {
      cancelClose();
      setActiveId(null);
    }
  }

  function focusRailRow(index: number) {
    const total = categories.length + 3;
    const target = ((index % total) + total) % total;
    railLinksRef.current[target]?.focus();
  }

  function handleRailKeyDown(
    event: KeyboardEvent<HTMLAnchorElement>,
    index: number,
    categoryId: number | null,
  ) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusRailRow(index + 1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      focusRailRow(index - 1);
    } else if (event.key === "ArrowRight" && categoryId !== null) {
      event.preventDefault();
      cancelClose();
      setActiveId(categoryId);
      requestAnimationFrame(() => {
        const firstLink =
          flyoutRef.current?.querySelector<HTMLElement>("a[href], button");
        firstLink?.focus();
      });
    } else if (event.key === "Escape" && mode === "rail") {
      cancelClose();
      setActiveId(null);
    }
  }

  function handleFlyoutKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" || event.key === "ArrowLeft") {
      if (mode === "rail") {
        event.preventDefault();
        const activeIndex = categories.findIndex(
          (category) => category.id === activeId,
        );
        cancelClose();
        setActiveId(null);
        if (activeIndex >= 0) {
          railLinksRef.current[activeIndex]?.focus();
        }
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const activeIndex = categories.findIndex(
          (category) => category.id === activeId,
        );
        if (activeIndex >= 0) {
          railLinksRef.current[activeIndex]?.focus();
        }
      }
    }
  }

  const quickLinks = [
    {
      href: `/${locale}/on-sale`,
      label: labels.onSale,
      icon: TagIcon,
      isSale: true,
    },
    {
      href: `/${locale}/bundle-builder`,
      label: labels.bundleBuilder,
      icon: BoxesIcon,
      isSale: false,
    },
    {
      href: `/${locale}/quote-request`,
      label: labels.quoteRequest,
      icon: FileTextIcon,
      isSale: false,
    },
  ] as const;

  const railList = (
    <nav aria-label={labels.navLabel} className="flex h-full flex-col py-2">
      <ul className="space-y-0.5 px-1.5">
        {categories.map((category, index) => {
          const isActive = activeCategory?.id === category.id;
          return (
            <li key={category.id}>
              <Link
                ref={(element) => {
                  railLinksRef.current[index] = element;
                }}
                href={`/${locale}/categories/${category.slug}`}
                aria-expanded={isActive ? true : undefined}
                aria-controls={isActive ? `${baseId}-flyout` : undefined}
                onPointerEnter={(event) =>
                  handleCategoryPointerEnter(event, category.id)
                }
                onFocus={() => {
                  cancelClose();
                  setActiveId(category.id);
                }}
                onKeyDown={(event) =>
                  handleRailKeyDown(event, index, category.id)
                }
                onClick={onNavigate}
                className={cn(
                  "flex min-h-10 items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none",
                  isActive
                    ? "bg-muted text-primary"
                    : "text-foreground hover:bg-muted/70 hover:text-primary",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <CategoryIcon
                    slug={category.enSlug || category.slug}
                    className={cn(
                      "size-4 shrink-0",
                      isActive ? "text-primary" : "text-primary/85",
                    )}
                  />
                  <span className="truncate">{category.name}</span>
                </span>
                <ChevronRightIcon
                  className={cn(
                    "size-4 shrink-0 transition-[translate] duration-150 motion-reduce:transition-none",
                    isActive
                      ? "translate-x-0.5 text-primary"
                      : "text-muted-foreground",
                  )}
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mx-3 my-2 border-t border-border" role="separator" />

      <ul className="space-y-0.5 px-1.5">
        {quickLinks.map((item, offset) => {
          const Icon = item.icon;
          const rowIndex = categories.length + offset;
          return (
            <li key={item.href}>
              <Link
                ref={(element) => {
                  railLinksRef.current[rowIndex] = element;
                }}
                href={item.href}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse" && mode === "rail") {
                    cancelClose();
                    setActiveId(null);
                  }
                }}
                onFocus={() => {
                  if (mode === "rail") {
                    cancelClose();
                    setActiveId(null);
                  }
                }}
                onKeyDown={(event) => handleRailKeyDown(event, rowIndex, null)}
                onClick={onNavigate}
                className={cn(
                  "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none",
                  item.isSale
                    ? "text-(--sale) hover:bg-destructive/10"
                    : "text-primary hover:bg-muted/70",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  if (mode === "dropdown") {
    return (
      <div
        className={cn(
          "grid overflow-hidden tile-3d lg:grid-cols-[220px_minmax(0,1fr)]",
          className,
        )}
      >
        <div className="border-r border-border bg-white">{railList}</div>
        <div
          id={`${baseId}-flyout`}
          ref={flyoutRef}
          onKeyDown={handleFlyoutKeyDown}
          className="min-w-0 bg-white p-5"
        >
          {activeCategory && (
            <FlyoutPanelContent
              category={activeCategory}
              locale={locale}
              currency={currency}
              labels={labels}
              onNavigate={onNavigate}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerLeave={scheduleClose}
      onBlur={handleContainerBlur}
      className={cn("h-full", className)}
    >
      <div className="h-full tile-3d">{railList}</div>

      {activeCategory && (
        /* Invisible left padding bridges the 16px hero column gap so pointer movement never triggers close. */
        <div
          id={`${baseId}-flyout`}
          ref={flyoutRef}
          onPointerEnter={cancelClose}
          onKeyDown={handleFlyoutKeyDown}
          className="hidden lg:absolute lg:top-0 lg:right-0 lg:left-[220px] lg:z-30 lg:block lg:min-h-full lg:pl-4"
        >
          <div className="min-h-full tile-3d p-5">
            <FlyoutPanelContent
              category={activeCategory}
              locale={locale}
              currency={currency}
              labels={labels}
              onNavigate={() => {
                cancelClose();
                setActiveId(null);
                onNavigate?.();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

type CategoryRailListProps = {
  categories: ReadonlyArray<{
    id: number;
    name: string;
    slug: string;
    enSlug?: string;
  }>;
  locale: Locale;
  activeCategoryId?: number;
  activePath?: string;
  labels: {
    navLabel: string;
    onSale: string;
    bundleBuilder: string;
    quoteRequest: string;
  };
  onNavigate?: () => void;
};

/** Plain category list (without flyouts) for the mobile drawer and catalog sidebar. */
export function CategoryRailList({
  categories,
  locale,
  activeCategoryId,
  activePath,
  labels,
  onNavigate,
}: CategoryRailListProps) {
  const onSaleHref = `/${locale}/on-sale`;
  const bundleHref = `/${locale}/bundle-builder`;
  const quoteHref = `/${locale}/quote-request`;

  return (
    <nav aria-label={labels.navLabel} className="space-y-2">
      <ul className="space-y-0.5">
        {categories.map((category) => {
          const href = `/${locale}/categories/${category.slug}`;
          const isCurrent =
            activeCategoryId === category.id || activePath === href;
          return (
            <li key={category.id}>
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                onClick={onNavigate}
                className={cn(
                  "flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10",
                  isCurrent
                    ? "bg-muted text-primary"
                    : "text-foreground hover:bg-muted/70 hover:text-primary",
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <CategoryIcon
                    slug={category.enSlug || category.slug}
                    className="size-4 shrink-0 text-primary"
                  />
                  <span className="truncate">{category.name}</span>
                </span>
                <ChevronRightIcon
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-border pt-2">
        <ul className="space-y-0.5">
          <li>
            <Link
              href={onSaleHref}
              aria-current={activePath === onSaleHref ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10",
                activePath === onSaleHref
                  ? "bg-destructive/10 text-(--sale)"
                  : "text-(--sale) hover:bg-destructive/10",
              )}
            >
              <TagIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{labels.onSale}</span>
            </Link>
          </li>
          <li>
            <Link
              href={bundleHref}
              aria-current={activePath === bundleHref ? "page" : undefined}
              onClick={onNavigate}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10"
            >
              <BoxesIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{labels.bundleBuilder}</span>
            </Link>
          </li>
          <li>
            <Link
              href={quoteHref}
              aria-current={activePath === quoteHref ? "page" : undefined}
              onClick={onNavigate}
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-primary transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-10"
            >
              <FileTextIcon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{labels.quoteRequest}</span>
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}
