"use client";

import { useEffect, useState } from "react";
import { cn } from "cn";

import { getCountdownParts, type CountdownParts } from "../home-helpers";

export type SaleCountdownLabels = {
  endsIn: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
};

type SaleCountdownProps = {
  endAt: string;
  labels: SaleCountdownLabels;
  variant?: "on-red" | "on-blue" | "on-light";
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * A value that rolls up to its new number, the old one leaving above. It rolls only
 * when the number changes, so showing the page again does not replay it.
 */
function RollingValue({ value }: { value: number }) {
  const [current, setCurrent] = useState(value);
  const [previous, setPrevious] = useState<number | null>(null);
  if (value !== current) {
    setPrevious(current);
    setCurrent(value);
  }

  return (
    <>
      {previous !== null && (
        <span
          key={previous}
          aria-hidden="true"
          className="countdown-digit-out"
          onAnimationEnd={() => setPrevious(null)}
        >
          {pad(previous)}
        </span>
      )}
      <span
        key={current}
        className={previous === null ? "block" : "countdown-digit"}
      >
        {pad(current)}
      </span>
    </>
  );
}

/** Time left until the sale's real end; renders nothing before the first tick or after it ends. */
export function SaleCountdown({
  endAt,
  labels,
  variant = "on-red",
}: SaleCountdownProps) {
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    const tick = () => setParts(getCountdownParts(endAt, Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endAt]);

  if (!parts) return null;

  // A changed value rolls in, except seconds: they change in place, so the band
  // does not move every second.
  const units: [number, string, boolean][] = [
    [parts.days, labels.days, true],
    [parts.hours, labels.hours, true],
    [parts.minutes, labels.minutes, true],
    [parts.seconds, labels.seconds, false],
  ];

  const isLight = variant === "on-light";

  return (
    <p
      className={cn(
        "flex flex-wrap items-center gap-2 text-sm font-semibold",
        isLight ? "text-foreground" : "text-white",
      )}
    >
      <span>{labels.endsIn}</span>
      <span className="flex items-center gap-1.5" role="timer" aria-live="off">
        {units.map(([value, label, rolls]) => (
          <span
            key={label}
            className={cn(
              "inline-flex min-w-9 flex-col items-center rounded-lg px-2 py-1",
              isLight
                ? "border border-border-strong/70 bg-muted text-foreground shadow-[inset_0_1px_2px_rgb(0_0_0/0.06)]"
                : "stay-light border border-white/80 bg-white text-foreground shadow-[inset_0_1px_2px_rgb(215_0_24/0.12),inset_0_-1px_0_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.22)] ring-1 ring-white/25",
            )}
          >
            <span className="relative block h-4 overflow-hidden text-base leading-none font-extrabold price">
              {rolls ? (
                <RollingValue value={value} />
              ) : (
                <span className="block">{pad(value)}</span>
              )}
            </span>
            <span className="text-[10px] leading-tight font-medium text-muted-foreground">
              {label}
            </span>
          </span>
        ))}
      </span>
    </p>
  );
}
