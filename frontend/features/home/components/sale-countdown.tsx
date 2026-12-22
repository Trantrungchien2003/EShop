"use client";

import { useEffect, useState } from "react";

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
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/** Time left until the sale's real end; renders nothing before the first tick or after it ends. */
export function SaleCountdown({ endAt, labels }: SaleCountdownProps) {
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    const tick = () => setParts(getCountdownParts(endAt, Date.now()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [endAt]);

  if (!parts) return null;

  const units: [number, string][] = [
    [parts.days, labels.days],
    [parts.hours, labels.hours],
    [parts.minutes, labels.minutes],
    [parts.seconds, labels.seconds],
  ];

  return (
    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white">
      <span>{labels.endsIn}</span>
      <span className="flex items-center gap-1.5" role="timer" aria-live="off">
        {units.map(([value, label]) => (
          <span
            key={label}
            className="inline-flex flex-col items-center rounded-lg bg-white px-2 py-1 text-[#0b2545] shadow-[0_3px_0_#0f4f8a]"
          >
            <span className="text-base leading-none font-extrabold price">
              {pad(value)}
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
