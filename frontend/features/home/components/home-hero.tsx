import type { ReactNode } from "react";
import {
  BadgeCheckIcon,
  BanknoteIcon,
  MessagesSquareIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

import { HeroStage } from "./hero-stage";

const SERVICE_ICONS = [
  BadgeCheckIcon,
  ShieldCheckIcon,
  BanknoteIcon,
  MessagesSquareIcon,
] as const;

type HomeService = {
  title: string;
  text: string;
};

type HomeHeroProps = {
  locale: Locale;
  title: string;
  description: string;
  shopProductsLabel: string;
  onSaleLabel: string;
  servicesLabel: string;
  services: readonly HomeService[];
  /** The two side banners, stacked beside the main banner on wide screens. */
  sideBanners: ReactNode;
};

export function HomeHero({
  locale,
  title,
  description,
  shopProductsLabel,
  onSaleLabel,
  servicesLabel,
  services,
  sideBanners,
}: HomeHeroProps) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-12">
        <section
          aria-labelledby="home-hero-title"
          className="relative overflow-hidden rounded-[18px] border border-white bg-[radial-gradient(120%_90%_at_75%_10%,#ffffff_0%,#dff0ff_42%,#b9dcfb_100%)] shadow-[0_4px_0_var(--sky-edge),0_24px_40px_-24px_var(--sky-glow)] lg:col-span-8"
        >
          <div className="grid items-stretch lg:min-h-[420px] lg:grid-cols-2">
            <div className="relative z-10 flex flex-col justify-center gap-5 px-5 pt-7 sm:px-8 sm:pt-9 lg:py-10 lg:pr-0 lg:pl-10">
              <h1
                id="home-hero-title"
                className="hero-rise text-[1.9rem] leading-[1.12] font-extrabold tracking-[-0.02em] text-balance text-foreground sm:text-4xl lg:text-[2.5rem]"
              >
                {title}
              </h1>
              <p className="hero-rise max-w-md text-[15px] leading-relaxed text-[#2b4763] [--rise-delay:70ms] sm:text-base">
                {description}
              </p>
              <div className="hero-rise flex flex-wrap gap-3 pt-1 [--rise-delay:140ms]">
                <a
                  href="#categories"
                  className="inline-flex min-h-11 press-3d items-center justify-center rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-[#1864ab] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-12 sm:px-6 sm:text-[15px]"
                >
                  {shopProductsLabel}
                </a>
                <Link
                  href={`/${locale}/on-sale`}
                  className="inline-flex min-h-11 press-3d items-center justify-center rounded-xl border border-[#b9d6f5] bg-white px-5 text-sm font-bold text-primary [--press-edge:#9cc7f0] hover:bg-[#f5faff] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-12 sm:px-6 sm:text-[15px]"
                >
                  {onSaleLabel}
                </Link>
              </div>
            </div>

            <HeroStage />
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1 lg:grid-rows-2">
          {sideBanners}
        </div>
      </div>

      <div className="overflow-hidden tile-3d">
        <ul
          aria-label={servicesLabel}
          className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4"
        >
          {services.map((service, index) => {
            const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
            return (
              <li
                key={service.title}
                className="flex items-center gap-2.5 bg-card px-3 py-3 sm:gap-3 sm:px-4"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-b from-[#4dabf7] to-primary text-white shadow-[0_3px_0_var(--sky-deep)] sm:size-10">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-bold text-foreground">
                    {service.title}
                  </span>
                  <span className="block text-xs leading-snug text-muted-foreground sm:text-[13px]">
                    {service.text}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
