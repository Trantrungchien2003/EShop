import { ArrowRightIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { formatPrice } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";
import { getRegion } from "@/lib/region/get-region";
import { getCurrency } from "@/lib/region/region";

import { getHomeBestSellers } from "../get-home-products";
import { getDisplayPrice } from "../home-helpers";

type BannerLabels = {
  label: string;
};

type TrackingLabels = {
  title: string;
  text: string;
  action: string;
};

type QuoteLabels = TrackingLabels;

const BANNER_CLASS =
  "group relative flex min-h-[200px] overflow-hidden rounded-[18px] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none";

/** The best-selling machine on a dark blue banner; the order tracking banner when there is none. */
export async function HomeBestSellerBanner({
  locale,
  labels,
  viewLabel,
  quoteOnlyLabel,
  tracking,
}: {
  locale: Locale;
  labels: BannerLabels;
  viewLabel: string;
  quoteOnlyLabel: string;
  tracking: TrackingLabels;
}) {
  const [products, region] = await Promise.all([
    getHomeBestSellers(locale),
    getRegion(),
  ]);
  const product = products[0];

  if (!product) return <HomeTrackingBanner locale={locale} labels={tracking} />;

  const currency = getCurrency(region);
  const price = getDisplayPrice(product, currency);

  return (
    <Link
      href={`/${locale}/products/${product.slug}`}
      className={`${BANNER_CLASS} bg-[radial-gradient(110%_120%_at_85%_20%,#339af0_0%,#1971c2_45%,#0f4f8a_100%)] text-white shadow-[0_4px_0_#0b3d6b,0_20px_32px_-20px_rgb(11_37_69/0.6)]`}
    >
      <div className="relative z-10 flex w-[58%] flex-col justify-between gap-3 p-5">
        <p className="line-clamp-3 text-[15px] leading-snug font-bold">
          <span className="sr-only">{labels.label}: </span>
          {product.name}
        </p>
        <div className="space-y-2">
          {price.kind === "quote" ? (
            <p className="text-sm font-semibold">{quoteOnlyLabel}</p>
          ) : (
            <p className="text-2xl leading-none font-extrabold price">
              {formatPrice(price.price, currency)}
              {price.kind === "sale" && (
                <span className="ml-2 rounded-md bg-white px-1.5 py-0.5 align-middle text-xs font-bold text-(--sale)">
                  -{price.percent}%
                </span>
              )}
            </p>
          )}
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-white/90 group-hover:text-white">
            {viewLabel}
            <ArrowRightIcon
              className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>

      <div className="absolute inset-y-0 right-4 flex w-[40%] items-center justify-center perspective-[700px]">
        <div className="relative aspect-square w-full max-w-40 -rotate-y-16 rounded-2xl bg-white shadow-[0_6px_0_#0b3d6b,0_24px_30px_-12px_rgb(0_0_0/0.45)] transition-transform duration-500 ease-out group-hover:-rotate-y-4 motion-reduce:transition-none">
          {product.imageUrl && (
            <Image
              src={product.imageUrl}
              alt=""
              fill
              sizes="180px"
              className="rounded-2xl object-contain p-2"
            />
          )}
          <span
            className="absolute -top-2.5 -left-2.5 z-10 rounded-full bg-[#ffd43b] px-2.5 py-1 text-xs leading-none font-bold whitespace-nowrap text-[#0b2545] shadow-[0_3px_0_#e0a800]"
            aria-hidden="true"
          >
            {labels.label}
          </span>
        </div>
      </div>
    </Link>
  );
}

function HomeTrackingBanner({
  locale,
  labels,
}: {
  locale: Locale;
  labels: TrackingLabels;
}) {
  return (
    <Link
      href={`/${locale}/order-tracking`}
      className={`${BANNER_CLASS} flex-col justify-between gap-3 bg-[radial-gradient(110%_120%_at_85%_20%,#339af0_0%,#1971c2_45%,#0f4f8a_100%)] p-5 text-white shadow-[0_4px_0_#0b3d6b,0_20px_32px_-20px_rgb(11_37_69/0.6)]`}
    >
      <div className="space-y-2">
        <p className="text-lg font-bold">{labels.title}</p>
        <p className="max-w-xs text-sm leading-relaxed text-white/90">
          {labels.text}
        </p>
      </div>
      <span className="inline-flex items-center gap-1 text-sm font-semibold">
        {labels.action}
        <ArrowRightIcon className="size-4" aria-hidden="true" />
      </span>
    </Link>
  );
}

/** Quote-only kiosks: the price is agreed with staff, so this banner asks for a quote. */
export function HomeQuoteBanner({
  locale,
  labels,
}: {
  locale: Locale;
  labels: QuoteLabels;
}) {
  return (
    <div className="relative flex min-h-[200px] overflow-hidden tile-3d rounded-[18px] bg-[radial-gradient(120%_120%_at_90%_10%,#ffffff_0%,#e7f5ff_50%,#cfe6fb_100%)]">
      <div className="relative z-10 flex w-[60%] flex-col justify-between gap-3 p-5">
        <div className="space-y-2">
          <p className="text-lg leading-snug font-bold text-foreground">
            {labels.title}
          </p>
          <p className="text-[13px] leading-relaxed text-[#2b4763]">
            {labels.text}
          </p>
        </div>
        <Link
          href={`/${locale}/quote-request`}
          className="inline-flex min-h-10 w-fit press-3d items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-[#1864ab] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none"
        >
          {labels.action}
        </Link>
      </div>
      <div
        className="pointer-events-none absolute right-2 bottom-0 flex h-[92%] w-[40%] flex-col items-center justify-end"
        aria-hidden="true"
      >
        <Image
          src="/images/home/pos-k2102.webp"
          alt=""
          width={391}
          height={720}
          sizes="110px"
          className="relative z-10 -mb-2 h-[86%] w-auto object-contain drop-shadow-[0_14px_12px_rgb(11_37_69/0.3)]"
        />
        <span className="block h-5 w-[86%] rounded-[50%] bg-[radial-gradient(ellipse,#ffffff,#b6dcfb)] shadow-[0_6px_0_#74c0fc]" />
      </div>
    </div>
  );
}
