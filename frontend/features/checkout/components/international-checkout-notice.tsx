import { cn } from "cn";
import { GlobeIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { formatTemplate } from "@/lib/format-template";
import type { Locale } from "@/lib/i18n/locales";

import type { CheckoutLabels } from "../types";

type InternationalCheckoutNoticeProps = {
  locale: Locale;
  labels: CheckoutLabels;
};

export function InternationalCheckoutNotice({
  locale,
  labels,
}: InternationalCheckoutNoticeProps) {
  return (
    <div className="space-y-6">
      <nav aria-label={labels.breadcrumbNav}>
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href={`/${locale}`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.home}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/${locale}/cart`}
              className="inline-flex min-h-10 items-center hover:text-foreground focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
            >
              {labels.cart}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-foreground">
            {labels.breadcrumb}
          </li>
        </ol>
      </nav>

      <section className="mx-auto max-w-2xl space-y-5 rounded-xl border border-border bg-card p-6 text-center sm:p-8">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary-text">
          <GlobeIcon className="size-6" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {labels.internationalHeading}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {labels.internationalDescription}
          </p>
        </div>

        <p className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm leading-relaxed text-foreground">
          {formatTemplate(labels.internationalRegionHint, {
            region: labels.regionVn,
            deliverTo: labels.deliverTo,
          })}
        </p>

        <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row">
          <Link
            href={`/${locale}/quote-request`}
            className={cn(
              buttonVariants({ size: "lg" }),
              "min-h-11 w-full px-6 text-base font-semibold sm:w-auto",
            )}
          >
            {labels.requestQuote}
          </Link>
          <Link
            href={`/${locale}/cart`}
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "min-h-11 w-full px-6 sm:w-auto",
            )}
          >
            {labels.backToCart}
          </Link>
        </div>
      </section>
    </div>
  );
}
