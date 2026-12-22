import type { ReactNode } from "react";

type HomeSectionHeadingProps = {
  id?: string;
  title: string;
  description?: string;
  /** A link or control on the right, such as "See all". */
  action?: ReactNode;
};

/** The heading shared by the home page sections: a small raised cube, the title and an optional link. */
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
          <svg
            viewBox="0 0 20 20"
            className="size-5 shrink-0"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M10 1 18.5 5.8v8.4L10 19 1.5 14.2V5.8Z" fill="#a5d8ff" />
            <path
              d="M10 1 18.5 5.8 10 10.6 1.5 5.8Z"
              fill="#ffffff"
              stroke="#74c0fc"
              strokeWidth=".8"
            />
            <path d="M10 10.6V19l8.5-4.8V5.8Z" fill="#1c7ed6" />
          </svg>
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
  "inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";
