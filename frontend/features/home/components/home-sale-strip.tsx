import { cn } from "cn";
import { ArrowRightIcon, PackageIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { getDisplayPrice } from "@/lib/catalog/display-price";
import { formatPrice } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeOnSaleProducts } from "../get-home-products";
import {
  formatProductCount,
  getEarliestSaleEnd,
  getHighestSalePercent,
  HOME_ON_SALE_PAGE_SIZE,
} from "../home-helpers";
import { SaleCountdown, type SaleCountdownLabels } from "./sale-countdown";

type HomeSaleStripProps = {
  locale: Locale;
  heading: string;
  seeAllLabel: string;
  countSingular: string;
  countPlural: string;
  originalPriceLabel: string;
  countdownLabels: SaleCountdownLabels;
};

const MAPLE_LEAF_PATH =
  "M12 2l2.1 2.7 3.5-1.5-1.1 3.3 2.8 1.5-3.4 1.1.3 2.4-2.9-1.6-1.3 2-1.3-2-2.9 1.6.3-2.4-3.4-1.1 2.8-1.5-1.1-3.3 3.5 1.5z";

/** Static diagonal texture, radial product glow and autumn maple leaf backdrop without looping motion. */
function SaleBannerBackdrop() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,rgb(255_255_255/0.06)_0_1px,transparent_1px_14px)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgb(255_255_255/0.16),transparent_48%),radial-gradient(ellipse_55%_85%_at_76%_50%,rgb(255_255_255/0.22),transparent_68%)]" />
      <svg
        viewBox="0 0 24 24"
        className="absolute -top-4 left-[34%] size-24 -rotate-18 text-white/[0.08]"
        fill="currentColor"
      >
        <path d={MAPLE_LEAF_PATH} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute -bottom-5 left-[18%] size-20 rotate-24 text-white/[0.07]"
        fill="currentColor"
      >
        <path d={MAPLE_LEAF_PATH} />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className="absolute -top-3 right-6 hidden size-28 rotate-12 text-white/[0.08] lg:block"
        fill="currentColor"
      >
        <path d={MAPLE_LEAF_PATH} />
      </svg>
    </div>
  );
}

/**
 * Full-width Brand Red gradient sale banner rendered only while at least one
 * sale is running. Pairs the highest discount, live countdown and CTA on the
 * left with up to 4 real on-sale product cards on the right.
 */
export async function HomeSaleStrip({
  locale,
  heading,
  seeAllLabel,
  countSingular,
  countPlural,
  originalPriceLabel,
  countdownLabels,
}: HomeSaleStripProps) {
  const region = await getRegion();
  const currency = getCurrency(region);
  const result = await getHomeOnSaleProducts(locale, currency);

  if (result.totalCount === 0 || result.items.length === 0) return null;

  const endAt = getEarliestSaleEnd(result.items);
  const highestPercent = getHighestSalePercent(result.items);
  const countText = formatProductCount(
    result.totalCount,
    countSingular,
    countPlural,
  );
  const saleItems = result.items.slice(0, HOME_ON_SALE_PAGE_SIZE);
  const useHorizontalCards = saleItems.length <= 2;

  return (
    <section aria-labelledby="home-sale-strip-title" className="pt-6">
      <div className="relative overflow-hidden rounded-xl bg-[linear-gradient(135deg,#d70018_0%,#b80014_54%,#9e0012_100%)] px-4 py-4 text-white shadow-sm sm:px-6 sm:py-5 lg:min-h-[176px]">
        <SaleBannerBackdrop />

        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          {/* Left: headline discount figure, count, countdown, and white CTA */}
          <div className="flex min-w-0 flex-col justify-center gap-3 lg:shrink-0">
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5">
              {highestPercent > 0 && (
                <span className="text-4xl leading-none font-extrabold price tracking-[-0.03em] text-white sm:text-5xl">
                  -{highestPercent}%
                </span>
              )}
              <div className="min-w-0 space-y-1">
                <h2
                  id="home-sale-strip-title"
                  className="text-lg leading-tight font-extrabold tracking-[-0.015em] text-white sm:text-xl"
                >
                  {heading}
                </h2>
                <span className="inline-flex items-center rounded-full bg-black/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {countText}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {endAt && (
                <SaleCountdown
                  endAt={endAt}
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

          {/* Right: up to 4 real on-sale products (right-aligned on desktop, horizontal scroll on phones) */}
          <div className="min-w-0 flex-1">
            <ul className="relative flex [scrollbar-width:none] items-stretch gap-2.5 overflow-x-auto py-0.5">
              {saleItems.map((item) => {
                const displayPrice = getDisplayPrice(item, currency);
                const percent =
                  displayPrice.kind === "sale"
                    ? displayPrice.percent
                    : (item.sale?.percent ?? 0);

                return (
                  <li
                    key={item.id}
                    className={cn(
                      "shrink-0 first:lg:ms-auto",
                      useHorizontalCards
                        ? saleItems.length === 1
                          ? "w-full sm:w-[320px] lg:w-[300px] xl:w-[330px]"
                          : "w-[260px] sm:w-[280px] lg:w-[250px] xl:w-[276px]"
                        : "w-[152px] sm:w-[164px] xl:w-[172px]",
                    )}
                  >
                    <Link
                      href={`/${locale}/products/${item.slug}`}
                      className={cn(
                        "group relative flex h-full rounded-xl bg-card text-foreground shadow-xs transition-[translate,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-3 focus-visible:ring-white/90 focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                        useHorizontalCards
                          ? "flex-row items-center gap-3 p-2.5 sm:p-3"
                          : "flex-col gap-1.5 p-2.5",
                      )}
                    >
                      <div
                        className={cn(
                          "stay-light relative shrink-0 overflow-hidden bg-image-well dark:rounded-lg",
                          useHorizontalCards
                            ? "size-20 sm:size-22"
                            : "h-20 w-full",
                        )}
                      >
                        {item.imageUrl ? (
                          <Image
                            src={item.imageUrl}
                            alt=""
                            fill
                            sizes={useHorizontalCards ? "88px" : "160px"}
                            className="object-contain p-1"
                          />
                        ) : (
                          <div
                            className="flex size-full items-center justify-center text-muted-foreground"
                            aria-hidden="true"
                          >
                            <PackageIcon className="size-7 opacity-40" />
                          </div>
                        )}

                        {percent > 0 && (
                          <span className="absolute top-0 left-0 rounded-full bg-(--sale) px-1.5 py-0.5 text-[11px] leading-none font-extrabold price text-white">
                            -{percent}%
                          </span>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span
                          className={cn(
                            "text-xs leading-snug font-medium text-foreground group-hover:text-primary-text",
                            useHorizontalCards
                              ? "line-clamp-2 sm:text-[13px]"
                              : "line-clamp-1",
                          )}
                        >
                          {item.name}
                        </span>

                        {displayPrice.kind === "sale" ? (
                          <div className="mt-auto flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            <span className="text-sm font-extrabold price text-sale-text">
                              {formatPrice(displayPrice.price, currency)}
                            </span>
                            <span className="text-[11px] price text-muted-foreground line-through">
                              <span className="sr-only">
                                {originalPriceLabel}{" "}
                              </span>
                              {formatPrice(displayPrice.original, currency)}
                            </span>
                          </div>
                        ) : displayPrice.kind === "regular" ? (
                          <span className="mt-auto text-sm font-extrabold price text-primary-text">
                            {formatPrice(displayPrice.price, currency)}
                          </span>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
