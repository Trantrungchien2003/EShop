import Image from "next/image";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

const HERO_IMAGES = [
  "/images/products/pos-1802-1803-w/1.webp",
  "/images/products/ocpp-80a/1.webp",
  "/images/products/ocbs-2087/1.webp",
  "/images/products/ecd-410g/1.webp",
] as const;

type HomeHeroProps = {
  locale: Locale;
  title: string;
  description: string;
  shopProductsLabel: string;
  onSaleLabel: string;
};

export function HomeHero({
  locale,
  title,
  description,
  shopProductsLabel,
  onSaleLabel,
}: HomeHeroProps) {
  return (
    // -mt-8 cancels <main>'s py-8 top padding so the hero meets the header flush.
    <section
      data-full-bleed
      className="-mt-8 bg-linear-to-br from-primary via-[oklch(0.32_0.13_260)] to-[oklch(0.21_0.08_260)] text-white"
    >
      <div className="page-width py-10 sm:py-14 lg:py-16">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-5 lg:col-span-7">
            <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl lg:leading-[1.12]">
              {title}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              {description}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#categories"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-white px-6 text-sm font-semibold text-primary transition-colors hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[oklch(0.28_0.11_260)] focus-visible:outline-none motion-reduce:transition-none sm:text-base"
              >
                {shopProductsLabel}
              </a>
              <Link
                href={`/${locale}/on-sale`}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/80 bg-transparent px-6 text-sm font-semibold text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[oklch(0.28_0.11_260)] focus-visible:outline-none motion-reduce:transition-none sm:text-base"
              >
                {onSaleLabel}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="grid grid-cols-4 gap-2.5 sm:gap-3 lg:ml-auto lg:max-w-[460px] lg:grid-cols-2 lg:gap-4">
              {HERO_IMAGES.map((src) => (
                <div
                  key={src}
                  className="relative aspect-square overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-white/20 lg:rounded-2xl"
                >
                  <Image
                    src={src}
                    alt=""
                    fill
                    preload
                    sizes="(min-width: 1024px) 225px, 25vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
