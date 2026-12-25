import type { ReactNode } from "react";

type HomeSectionHeadingProps = {
  id?: string;
  title: string;
  description?: string;
  /** A link or control on the right, such as "See all". */
  action?: ReactNode;
};

/** The heading shared by the home page sections: a vertical brand-red bar, the title and an optional link. */
export function HomeSectionHeading({
  id,
  title,
  description,
  action,
}: HomeSectionHeadingProps) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="min-w-0 space-y-1">
        <h2
          id={id}
          className="flex items-center gap-2.5 text-xl font-extrabold tracking-[-0.015em] text-foreground sm:text-2xl"
        >
          <span
            className="h-5 w-1 shrink-0 rounded-full bg-primary sm:h-6"
            aria-hidden="true"
          />
          {title}
        </h2>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export const SEE_ALL_LINK_CLASS =
  "group inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-sm font-semibold text-primary-text shadow-2xs transition-[border-color,background-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/35 hover:bg-accent hover:shadow-xs active:bg-primary/10 active:text-primary-hover-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:hover:border-primary-text/45 dark:active:bg-primary/20 motion-reduce:transition-none sm:min-h-9";

export const SEE_ALL_ARROW_CLASS =
  "size-4 shrink-0 motion-safe:transition-[translate] motion-safe:duration-150 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:translate-x-0.5";
