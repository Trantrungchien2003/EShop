"use client";

import { CheckCircle2Icon, CircleIcon, XCircleIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatTemplate } from "@/lib/format-template";
import type { Dictionary } from "@/lib/i18n/get-dictionary";
import type { Locale } from "@/lib/i18n/locales";
import type { OrderHistoryEntry, OrderStatus } from "@/lib/orders/types";
import { formatVietnamTimeForLocale } from "@/lib/vietnam-time";

import { buildOrderSteps } from "../order-steps";

type OrderStatusStepsProps = {
  status: OrderStatus;
  history: readonly OrderHistoryEntry[];
  locale: Locale;
  labels: Dictionary["orderTracking"];
};

export function OrderStatusSteps({
  status,
  history,
  locale,
  labels,
}: OrderStatusStepsProps) {
  const summary = buildOrderSteps(status, history);

  if (summary.kind === "cancelled") {
    return (
      <section
        aria-labelledby="order-status-heading"
        className="space-y-4 rounded-xl border border-destructive/30 bg-card p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="order-status-heading"
            className="text-lg font-bold tracking-tight text-foreground"
          >
            {labels.statusHeading}
          </h2>
          <Badge variant="destructive" className="gap-1.5 px-3 py-1 text-xs">
            <XCircleIcon className="size-3.5" aria-hidden="true" />
            <span>{labels.statuses.cancelled}</span>
          </Badge>
        </div>

        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3.5 text-sm text-destructive">
          <p className="font-medium">
            {summary.cancelledAt
              ? `${formatTemplate(labels.cancelledAt, {
                  time: formatVietnamTimeForLocale(summary.cancelledAt, locale),
                })} (${labels.vietnamTimeSuffix})`
              : labels.statuses.cancelled}
          </p>
        </div>

        {summary.history.length > 0 && (
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">
              {labels.historyHeading}
            </h3>
            <ol className="space-y-2 border-l-2 border-border pl-4 text-sm">
              {summary.history.map((entry, index) => (
                <li
                  key={`${entry.status}-${entry.at}-${index}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5"
                >
                  <span className="font-medium text-foreground">
                    {labels.statuses[entry.status]}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatVietnamTimeForLocale(entry.at, locale)} (
                    {labels.vietnamTimeSuffix})
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      aria-labelledby="order-status-heading"
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2
          id="order-status-heading"
          className="text-lg font-bold tracking-tight text-foreground"
        >
          {labels.statusHeading}
        </h2>
        <span className="text-xs text-muted-foreground">
          {labels.vietnamTimeSuffix}
        </span>
      </div>

      <ol className="grid gap-3 sm:grid-cols-4">
        {summary.steps.map((step) => {
          const isReached =
            step.state === "completed" || step.state === "current";
          const isCurrent = step.state === "current";

          return (
            <li
              key={step.status}
              aria-current={isCurrent ? "step" : undefined}
              className={
                isCurrent
                  ? "flex items-start gap-3 rounded-lg border-2 border-primary bg-primary/5 p-3 sm:flex-col sm:gap-2"
                  : isReached
                    ? "flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 sm:flex-col sm:gap-2 dark:border-emerald-900 dark:bg-emerald-950/60"
                    : "flex items-start gap-3 rounded-lg border border-border bg-muted/20 p-3 sm:flex-col sm:gap-2"
              }
            >
              <div className="flex items-center gap-2">
                {isReached ? (
                  <CheckCircle2Icon
                    className={
                      isCurrent
                        ? "size-5 shrink-0 text-primary-text"
                        : "size-5 shrink-0 text-emerald-700 dark:text-emerald-300"
                    }
                    aria-hidden="true"
                  />
                ) : (
                  <CircleIcon
                    className="size-5 shrink-0 text-muted-foreground/50"
                    aria-hidden="true"
                  />
                )}
                {isCurrent && (
                  <Badge className="text-[11px]">
                    {labels.currentStepBadge}
                  </Badge>
                )}
              </div>

              <div className="min-w-0 space-y-0.5">
                <p
                  className={
                    isReached
                      ? "text-sm font-semibold text-foreground"
                      : "text-sm font-medium text-muted-foreground"
                  }
                >
                  {labels.statuses[step.status]}
                </p>
                {step.at && (
                  <p className="text-xs text-muted-foreground">
                    {formatVietnamTimeForLocale(step.at, locale)}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
