import {
  ArrowRightIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  UtensilsCrossedIcon,
  WarehouseIcon,
} from "lucide-react";
import Link from "next/link";

import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

import { buildIndustrySearchHref } from "../home-helpers";

type IndustriesDictionary = Dictionary["home"]["industries"];
type IndustryKey = keyof IndustriesDictionary;

const INDUSTRY_ORDER: ReadonlyArray<{
  key: IndustryKey;
  icon: typeof UtensilsCrossedIcon;
}> = [
  { key: "restaurant", icon: UtensilsCrossedIcon },
  { key: "supermarket", icon: ShoppingCartIcon },
  { key: "fashion", icon: ShoppingBagIcon },
  { key: "warehouse", icon: WarehouseIcon },
];

type HomeIndustriesProps = {
  locale: Locale;
  heading: string;
  description: string;
  industries: IndustriesDictionary;
};

export function HomeIndustries({
  locale,
  heading,
  description,
  industries,
}: HomeIndustriesProps) {
  return (
    // -mb-8 cancels <main>'s py-8 bottom padding so this band meets the footer flush.
    <section
      data-full-bleed
      className="-mb-8 border-t border-border bg-muted/60"
    >
      <div className="page-width py-12 sm:py-16">
        <div className="mb-8 max-w-2xl space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {heading}
          </h2>
          <p className="text-sm leading-relaxed text-foreground/80 sm:text-base">
            {description}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {INDUSTRY_ORDER.map(({ key, icon: Icon }) => {
            const industry = industries[key];

            return (
              <article
                key={key}
                className="flex flex-col rounded-xl border border-border bg-card p-5 shadow-xs"
              >
                <div
                  className="mb-4 inline-flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </div>

                <h3 className="text-base font-semibold text-card-foreground">
                  {industry.title}
                </h3>
                <p className="mt-1.5 mb-4 text-sm leading-relaxed text-foreground/75">
                  {industry.description}
                </p>

                <ul className="mt-auto border-t border-border pt-3">
                  {industry.links.map((link) => (
                    <li key={link.query}>
                      <Link
                        href={buildIndustrySearchHref(locale, link.query)}
                        className="inline-flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-1 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-8"
                      >
                        <span>{link.label}</span>
                        <ArrowRightIcon
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
