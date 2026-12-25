import { cn } from "cn";
import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { formatTemplate } from "@/lib/format-template";
import { GUIDE_SLUGS } from "@/lib/guides/guide-slugs";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";

import { getGuide } from "../get-guide";
import { GuideBreadcrumb } from "./guide-breadcrumb";
import { GuideIllustration } from "./guide-illustration";

export async function GuidesHubView() {
  const [locale, { guides }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);
  return (
    <div className="space-y-6">
      <GuideBreadcrumb />
      <header className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {guides.title}
        </h1>
        <p className="leading-relaxed text-muted-foreground">{guides.intro}</p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {GUIDE_SLUGS.map((slug, index) => {
          const guide = getGuide(locale, slug);
          const remote = slug === "ultraviewer";
          return (
            <li key={slug} className={cn(remote && "col-span-full")}>
              <Link
                href={`/${locale}/guides/${slug}`}
                className={cn(
                  "group flex h-full flex-col gap-4 rounded-xl border border-border bg-card p-4 hover:border-(--border-strong) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  remote && "sm:flex-row sm:items-center sm:gap-8 sm:p-6",
                )}
              >
                <GuideIllustration
                  src={guide.steps[0].image}
                  alt=""
                  eager={index === 0}
                  className={cn(remote && "sm:w-1/3 sm:max-w-xs")}
                />
                <div className="flex flex-1 flex-col gap-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {remote ? guides.remoteSupport : guide.kicker}
                  </p>
                  <h2
                    className={cn(
                      "font-bold tracking-tight text-pretty group-hover:text-primary-text",
                      remote ? "text-xl sm:text-2xl" : "text-lg",
                    )}
                  >
                    {guide.title}
                  </h2>
                  <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
                    {guide.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold">
                      {formatTemplate(guides.stepCount, {
                        n: guide.steps.length,
                      })}
                    </span>
                    <ArrowRightIcon
                      aria-hidden="true"
                      className="size-5 text-primary-text"
                    />
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
