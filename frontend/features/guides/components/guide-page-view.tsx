import { cn } from "cn";
import { CheckIcon, ShieldAlertIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { formatTemplate } from "@/lib/format-template";
import type { GuideSlug } from "@/lib/guides/guide-slugs";
import { getDictionary, getLocale } from "@/lib/i18n/get-dictionary";
import { buildSharedAlternates } from "@/lib/site-url";

import { getGuide } from "../get-guide";
import { GuideBreadcrumb } from "./guide-breadcrumb";
import { GuideIllustration } from "./guide-illustration";
import { GuideVideo } from "./guide-video";

export async function getGuideMetadata(slug: GuideSlug): Promise<Metadata> {
  const locale = await getLocale();
  const { title, description } = getGuide(locale, slug);
  return {
    title,
    description,
    alternates: buildSharedAlternates(locale, `/guides/${slug}`),
  };
}

export async function GuidePageView({ slug }: { slug: GuideSlug }) {
  const [locale, { guides }] = await Promise.all([
    getLocale(),
    getDictionary(),
  ]);
  const guide = getGuide(locale, slug);
  const remote = slug === "ultraviewer";
  return (
    <div className="space-y-6">
      <GuideBreadcrumb title={guide.title} />
      <article className="mx-auto max-w-5xl space-y-6 wrap-anywhere sm:space-y-8">
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold text-muted-foreground">
              {guide.kicker}
            </p>
            <span className="rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold">
              {formatTemplate(guides.stepCount, { n: guide.steps.length })}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            {guide.title}
          </h1>
          <p className="max-w-3xl leading-relaxed text-muted-foreground">
            {guide.intro}
          </p>
        </header>
        <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-xl font-bold tracking-tight">{guides.needs}</h2>
          <ul className="grid gap-x-8 gap-y-3 text-sm leading-relaxed sm:text-base md:grid-cols-2">
            {guide.needs.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckIcon
                  className="mt-1 size-4 shrink-0"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
        </section>
        <ol className="space-y-4">
          {guide.steps.map((step, index) => (
            <li
              key={step.image}
              className="grid items-center gap-5 rounded-xl border border-border bg-card p-4 sm:p-6 md:grid-cols-2 md:gap-8"
            >
              <GuideIllustration
                src={step.image}
                alt={step.imageAlt}
                eager={index === 0}
                className={cn(index % 2 === 1 && "md:order-last")}
              />
              <div className="space-y-3">
                <h2 className="flex items-center gap-3 text-lg font-bold tracking-tight sm:text-xl">
                  <span className="text-4xl font-extrabold text-primary-text tabular-nums">
                    {index + 1}
                  </span>
                  {step.heading}
                </h2>
                {step.text.split("\n").map((paragraph) => (
                  <p key={paragraph} className="leading-relaxed">
                    {paragraph}
                  </p>
                ))}
              </div>
            </li>
          ))}
        </ol>
        {guide.video && (
          <GuideVideo
            video={guide.video}
            poster={guide.steps[0].image}
            labels={{
              videoHeading: guides.videoHeading,
              playVideo: guides.playVideo,
              videoBy: guides.videoBy,
            }}
          />
        )}
        <section className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight">{guides.tips}</h2>
          <ul className="list-disc space-y-2 pl-5 leading-relaxed">
            {guide.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </section>
        {guide.notes && (
          <aside className="space-y-3 rounded-xl border border-l-4 border-border border-l-foreground bg-card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-xl font-bold tracking-tight">
              <ShieldAlertIcon className="size-6" aria-hidden="true" />
              {guides.safety}
            </h2>
            <ul className="list-disc space-y-2 pl-5 leading-relaxed">
              {guide.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </aside>
        )}
        <section className="space-y-3 rounded-xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-xl font-bold tracking-tight">{guides.help}</h2>
          <p className="leading-relaxed text-muted-foreground">
            {remote ? guides.remoteHelpText : guides.helpText}
          </p>
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
            <Link
              href={`/${locale}/contact`}
              className={cn(buttonVariants(), "min-h-11 px-5")}
            >
              {guides.contact}
            </Link>
            <Link
              href={`/${locale}/repair-request`}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 px-5",
              )}
            >
              {guides.repair}
            </Link>
            {!remote && (
              <Link
                href={`/${locale}/guides/ultraviewer`}
                className={cn(
                  buttonVariants({ variant: "link" }),
                  "h-auto min-h-11 text-center whitespace-normal",
                )}
              >
                {getGuide(locale, "ultraviewer").title}
              </Link>
            )}
          </div>
        </section>
      </article>
    </div>
  );
}
