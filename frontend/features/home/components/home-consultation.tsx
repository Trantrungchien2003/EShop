import type { ReactNode } from "react";
import { ArrowRightIcon, CheckCircle2Icon } from "lucide-react";
import Link from "next/link";

import type { Locale } from "@/lib/i18n/locales";

type HomeConsultationProps = {
  locale: Locale;
  heading: string;
  description: string;
  benefits: readonly string[];
  quoteLinkLabel: string;
  children: ReactNode;
};

export function HomeConsultation({
  locale,
  heading,
  description,
  benefits,
  quoteLinkLabel,
  children,
}: HomeConsultationProps) {
  return (
    <section
      id="consultation"
      aria-labelledby="home-consultation-title"
      data-full-bleed
      className="mt-12 -mb-8 scroll-mt-6 border-t border-white bg-[linear-gradient(180deg,#f7fbff_0%,#e3f1fe_45%,#cfe6fb_100%)] py-12 sm:py-14"
    >
      <div className="page-width">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="space-y-5 lg:col-span-5">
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

            <div className="pt-1">
              <Link
                href={`/${locale}/quote-request`}
                className="inline-block rounded-md py-2.5 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:py-1.5"
              >
                {quoteLinkLabel}
                <ArrowRightIcon
                  className="ml-1.5 inline size-4 align-[-3px]"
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
