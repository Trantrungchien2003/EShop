import {
  ArrowRightIcon,
  BriefcaseIcon,
  DumbbellIcon,
  Gamepad2Icon,
  LuggageIcon,
  ShoppingBagIcon,
  ShoppingCartIcon,
  UtensilsCrossedIcon,
  WarehouseIcon,
} from "lucide-react";
import Link from "next/link";

import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";

import { buildNeedSearchHref } from "../home-helpers";
import { HomeSectionHeading } from "./home-section-heading";

type NeedsDictionary = Dictionary["home"]["needs"];
type NeedKey = keyof NeedsDictionary;

const NEED_ORDER: ReadonlyArray<{
  key: NeedKey;
  icon: typeof BriefcaseIcon;
}> = [
  { key: "restaurant", icon: UtensilsCrossedIcon },
  { key: "supermarket", icon: ShoppingCartIcon },
  { key: "fashion", icon: ShoppingBagIcon },
  { key: "warehouse", icon: WarehouseIcon },
  { key: "work", icon: BriefcaseIcon },
  { key: "gaming", icon: Gamepad2Icon },
  { key: "travel", icon: LuggageIcon },
  { key: "sport", icon: DumbbellIcon },
];

type HomeNeedsProps = {
  locale: Locale;
  heading: string;
  description: string;
  needs: NeedsDictionary;
};

/** Image-less tiles for kinds of store and common needs with icons and curated search chips. */
export function HomeNeeds({
  locale,
  heading,
  description,
  needs,
}: HomeNeedsProps) {
  return (
    <section aria-labelledby="home-needs-title" className="pt-10">
      <HomeSectionHeading
        id="home-needs-title"
        title={heading}
        description={description}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {NEED_ORDER.map(({ key, icon: Icon }) => {
          const need = needs[key];

          return (
            <article key={key} className="flex flex-col tile-3d p-5">
              <div className="mb-3 flex items-center gap-3">
                <span
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary-text"
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </span>
                <h3 className="text-base leading-snug font-bold text-card-foreground">
                  {need.title}
                </h3>
              </div>

              <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
                {need.description}
              </p>

              <ul className="mt-auto flex flex-wrap gap-2">
                {need.links.map((link) => (
                  <li key={link.query}>
                    <Link
                      href={buildNeedSearchHref(locale, link.query)}
                      className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-muted px-3 text-[13px] font-semibold text-foreground transition-colors hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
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
