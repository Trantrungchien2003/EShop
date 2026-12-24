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
        "group relative flex min-h-28 flex-col justify-between gap-3 overflow-hidden rounded-xl border bg-card p-3 transition-colors hover:border-white/20 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none sm:min-h-32 sm:p-4",
        accent &&
          "border-primary/40 bg-[radial-gradient(120%_90%_at_0%_0%,rgb(215_0_24/0.22),transparent_60%),var(--card)] shadow-(--admin-glow) hover:border-primary/60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-medium text-muted-foreground">
          {label}
        </span>
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-muted-foreground",
            accent && "bg-primary/15 text-primary",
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
            className="size-3.5 shrink-0 transition-[translate] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
          />
        </p>
      </div>
    </Link>
  );
}
