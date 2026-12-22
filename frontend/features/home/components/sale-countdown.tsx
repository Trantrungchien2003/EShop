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
  variant?: "on-blue" | "on-light";
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * A value that rolls to its new number, the old one leaving below. It rolls only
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
  variant = "on-blue",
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
                ? "border border-border bg-muted text-foreground shadow-[0_2px_0_var(--sky-edge)]"
                : "bg-white text-[#0b2545] shadow-[0_3px_0_#0f4f8a]",
            )}
          >
            <span className="relative block h-4 overflow-hidden text-base leading-none font-extrabold price">
              {rolls ? (
                <RollingValue value={value} />
              ) : (
                <span className="block">{pad(value)}</span>
              )}
            </span>
            <span className="text-[10px] leading-tight font-medium text-[#4a6380]">
              {label}
            </span>
          </span>
        ))}
      </span>
    </p>
  );
}
