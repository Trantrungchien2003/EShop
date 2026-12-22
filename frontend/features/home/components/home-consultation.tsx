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
    // -mb-8 cancels <main>'s py-8 bottom padding so this band meets the footer flush.
    <section
      id="consultation"
      data-full-bleed
      className="-mb-8 border-t border-border bg-primary/[0.04]"
    >
      <div className="page-width py-12 sm:py-16">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="space-y-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {heading}
              </h2>
              <p className="text-sm leading-relaxed text-foreground/80 sm:text-base">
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
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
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
