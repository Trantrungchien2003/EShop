import { ArrowRightIcon, TagIcon } from "lucide-react";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeOnSaleProducts } from "../get-home-products";
import {
  formatProductCount,
  getEarliestSaleEnd,
  getHighestSalePercent,
} from "../home-helpers";
import { SaleCountdown, type SaleCountdownLabels } from "./sale-countdown";

type HomeSaleStripProps = {
  locale: Locale;
  heading: string;
  seeAllLabel: string;
  countSingular: string;
  countPlural: string;
  countdownLabels: SaleCountdownLabels;
};

/** Full-width tile-3d sale strip rendered only while at least one sale is running. */
export async function HomeSaleStrip({
  locale,
  heading,
  seeAllLabel,
  countSingular,
  countPlural,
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

  return (
    <section aria-labelledby="home-sale-strip-title" className="pt-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 tile-3d rounded-[18px] px-4 py-3.5 sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="inline-flex items-center gap-1 rounded-full bg-(--sale) px-3 py-1 text-xs font-extrabold price text-white shadow-[0_2px_0_#8f1d1d]">
            <TagIcon className="size-3.5 shrink-0" aria-hidden="true" />
            {highestPercent > 0 ? `-${highestPercent}%` : heading}
          </span>
          <h2
            id="home-sale-strip-title"
            className="text-base font-extrabold tracking-[-0.015em] text-foreground sm:text-lg"
          >
            {heading}
          </h2>
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
            {countText}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {endAt && (
            <SaleCountdown
              endAt={endAt}
              labels={countdownLabels}
              variant="on-light"
            />
          )}

          <Link
            href={`/${locale}/on-sale`}
            className="inline-flex min-h-11 press-3d items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-[#1864ab] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-10"
          >
            <span>{seeAllLabel}</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
