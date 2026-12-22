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
import { HomeSectionHeading } from "./home-section-heading";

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

/** Image-less industry solution tiles with icons and curated search chips. */
export function HomeIndustries({
  locale,
  heading,
  description,
  industries,
}: HomeIndustriesProps) {
  return (
    <section aria-labelledby="home-industries-title" className="pt-10">
      <HomeSectionHeading
        id="home-industries-title"
        title={heading}
        description={description}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {INDUSTRY_ORDER.map(({ key, icon: Icon }) => {
          const industry = industries[key];

          return (
            <article key={key} className="flex flex-col tile-3d p-5">
              <div className="mb-3 flex items-center gap-3">
                <span
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-linear-to-b from-[#4dabf7] to-primary text-white shadow-[0_3px_0_var(--sky-deep)]"
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </span>
                <h3 className="text-base leading-snug font-bold text-card-foreground">
                  {industry.title}
                </h3>
              </div>

              <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
                {industry.description}
              </p>

              <ul className="mt-auto flex flex-wrap gap-2">
                {industry.links.map((link) => (
                  <li key={link.query}>
                    <Link
                      href={buildIndustrySearchHref(locale, link.query)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-muted px-3 text-[13px] font-semibold text-primary transition-colors hover:bg-[#cfe6fb] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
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
    </section>
  );
}
