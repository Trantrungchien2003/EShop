import { ArrowUpRightIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type KpiTileProps = {
  href: string;
  label: string;
  /** A number, a formatted amount, or null when it did not load. */
  value: number | string | null;
  hint?: string;
  icon: LucideIcon;
  /** The one figure that most needs action gets the red glow. */
  accent?: boolean;
};

export function KpiTile({
  href,
  label,
  value,
  hint,
  icon: Icon,
  accent = false,
}: KpiTileProps) {
  const failed = value === null;
  return (
    <Link
      href={href}
      className={cn(
        "group relative flex min-h-28 flex-col justify-between gap-3 overflow-hidden rounded-xl border bg-card p-3 transition-[border-color,box-shadow,translate] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none sm:min-h-32 sm:p-4",
        accent
          ? "border-primary/40 bg-[radial-gradient(120%_90%_at_0%_0%,rgb(215_0_24/0.22),transparent_60%),var(--card)] shadow-(--admin-glow) hover:border-primary/60 dark:hover:border-primary-text/55"
          : "hover:border-primary/35 hover:shadow-[0_12px_26px_-12px_rgb(15_41_66/0.16),0_4px_10px_-6px_rgb(15_41_66/0.08)] dark:hover:border-primary-text/35 dark:hover:shadow-[0_12px_28px_-12px_rgb(215_0_24/0.28),0_0_0_1px_rgb(255_92_106/0.12)]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">
          {label}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 motion-reduce:transition-none",
            accent
              ? "bg-primary/15 text-primary-text"
              : "bg-foreground/5 text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary-text",
          )}
        >
          <Icon className="size-4" />
        </span>
      </div>
      <div className="space-y-1">
        <p
          className={cn(
            "font-heading text-2xl leading-none font-semibold tracking-tight [overflow-wrap:anywhere] tabular-nums sm:text-3xl",
            failed && "text-xl text-muted-foreground",
          )}
        >
          {failed ? "Không tải được" : value}
        </p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <span className="min-w-0 flex-1">{hint ?? "Xem danh sách"}</span>
          <ArrowUpRightIcon
            aria-hidden="true"
            className="size-3.5 shrink-0 group-hover:text-primary-text motion-safe:transition-[translate,color] motion-safe:duration-150 motion-safe:ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 motion-reduce:transition-none"
          />
        </p>
      </div>
    </Link>
  );
}
