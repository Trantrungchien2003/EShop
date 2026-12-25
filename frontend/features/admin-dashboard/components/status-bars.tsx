import Link from "next/link";

import type { DashboardStatus } from "../types";

const STATUSES: { status: DashboardStatus; label: string }[] = [
  { status: "new", label: "Mới" },
  { status: "confirmed", label: "Đã xác nhận" },
  { status: "shipping", label: "Đang giao" },
  { status: "completed", label: "Hoàn thành" },
  { status: "cancelled", label: "Đã hủy" },
];

type StatusBarsProps = {
  title: string;
  note: string;
  counts: Record<DashboardStatus, number>;
};

/** One hue: the label beside each bar says which status it is, and the count is written out. */
export function StatusBars({ title, note, counts }: StatusBarsProps) {
  const max = Math.max(1, ...STATUSES.map(({ status }) => counts[status]));
  const total = STATUSES.reduce((sum, { status }) => sum + counts[status], 0);

  return (
    <section className="min-w-0 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        <p className="text-xs text-muted-foreground tabular-nums">
          {total} đơn
        </p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
      <ul className="mt-4 space-y-3">
        {STATUSES.map(({ status, label }) => (
          <li key={status}>
            <Link
              href={`/admin/orders?status=${status}`}
              className="group -mx-2 block rounded-md px-2 py-1 transition-colors duration-150 hover:bg-accent/70 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none dark:hover:bg-white/[0.045]"
            >
              <span className="flex items-baseline justify-between gap-3 text-sm">
                <span className="group-hover:underline">{label}</span>
                <span className="font-medium tabular-nums">
                  {counts[status]}
                </span>
              </span>
              <span
                aria-hidden="true"
                className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-foreground/8"
              >
                <span
                  className="block h-full rounded-full bg-(--chart-1)"
                  style={{ width: `${(counts[status] / max) * 100}%` }}
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
