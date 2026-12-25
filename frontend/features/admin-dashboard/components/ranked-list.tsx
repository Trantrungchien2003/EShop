import Link from "next/link";
import type { ReactNode } from "react";

export type RankedItem = {
  key: string;
  href: string;
  name: string;
  detail: string;
  value: string;
  /** From 0 to 1, drawn as a thin bar under the row. */
  share?: number;
};

type RankedListProps = {
  title: string;
  action: { href: string; label: string };
  items: RankedItem[] | null;
  empty: ReactNode;
};

export function RankedList({ title, action, items, empty }: RankedListProps) {
  return (
    <section className="flex min-w-0 flex-col rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        <Link
          href={action.href}
          className="rounded-sm text-xs font-medium text-primary-text hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
        >
          {action.label}
        </Link>
      </div>
      {items === null ? (
        <p className="mt-4 text-sm text-muted-foreground">Không tải được.</p>
      ) : items.length === 0 ? (
        <div className="mt-4 text-sm text-muted-foreground">{empty}</div>
      ) : (
        <ol className="mt-3 divide-y divide-border">
          {items.map((item, index) => (
            <li
              key={item.key}
              className="-mx-2 px-2 py-2.5 transition-colors duration-150 hover:bg-accent/70 motion-reduce:transition-none dark:hover:bg-white/[0.045]"
            >
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 w-4 shrink-0 text-xs text-muted-foreground tabular-nums"
                >
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={item.href}
                    className="line-clamp-1 rounded-sm text-sm font-medium hover:underline focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {item.name}
                  </Link>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.detail}
                  </p>
                  {item.share !== undefined && (
                    <span
                      aria-hidden="true"
                      className="mt-1.5 block h-1 overflow-hidden rounded-full bg-foreground/8"
                    >
                      <span
                        className="block h-full rounded-full bg-(--chart-1)/80"
                        style={{ width: `${Math.max(4, item.share * 100)}%` }}
                      />
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-sm font-medium tabular-nums">
                  {item.value}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
