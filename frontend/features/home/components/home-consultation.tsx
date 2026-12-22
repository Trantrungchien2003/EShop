import type { ReactNode } from "react";
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BanknoteIcon,
  CheckCircle2Icon,
  MessagesSquareIcon,
  ShieldCheckIcon,
} from "lucide-react";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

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

type HomeConsultationProps = {
  locale: Locale;
  heading: string;
  description: string;
  benefits: readonly string[];
  servicesLabel: string;
  services: readonly HomeService[];
  quoteLinkLabel: string;
  children: ReactNode;
};

/** Business & consultation band: business guidance and store commitments beside the form on desktop. */
export function HomeConsultation({
  locale,
  heading,
  description,
  benefits,
  servicesLabel,
  services,
  quoteLinkLabel,
  children,
}: HomeConsultationProps) {
  return (
    <section
      id="consultation"
      aria-labelledby="home-consultation-title"
      data-full-bleed
      className="mt-12 -mb-6 scroll-mt-6 border-t border-white bg-[linear-gradient(180deg,#f7fbff_0%,#e3f1fe_45%,#cfe6fb_100%)] py-12 sm:-mb-8 sm:py-14"
    >
      <div className="page-width">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-2.5">
              <h2
                id="home-consultation-title"
                className="text-2xl font-extrabold tracking-[-0.015em] text-foreground sm:text-3xl"
              >
                {heading}
              </h2>
              <p className="text-sm leading-relaxed text-[#2b4763] sm:text-base">
                {description}
              </p>
            </div>

            <ul className="space-y-3">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-3">
                  <CheckCircle2Icon
                    className="mt-0.5 size-5 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span className="text-sm leading-relaxed text-foreground/90 sm:text-base">
                    {benefit}
                  </span>
                </li>
              ))}
            </ul>

            <ul
              aria-label={servicesLabel}
              className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2"
            >
              {services.map((service, index) => {
                const Icon = SERVICE_ICONS[index % SERVICE_ICONS.length];
                return (
                  <li
                    key={service.title}
                    className="flex items-center gap-2.5 bg-white/90 px-3.5 py-3"
                  >
                    <span
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-primary"
                      aria-hidden="true"
                    >
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs leading-snug font-bold text-foreground">
                        {service.title}
                      </span>
                      <span className="block text-xs leading-snug text-muted-foreground">
                        {service.text}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>

            <div>
              <Link
                href={`/${locale}/quote-request`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
              >
                <span>{quoteLinkLabel}</span>
                <ArrowRightIcon
                  className="size-4 shrink-0"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">{children}</div>
        </div>
      </div>
    </section>
  );
}
