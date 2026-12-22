"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "cn";

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  /** Largest tilt in degrees at the card's edge. */
  maxTilt?: number;
};

function canTilt(): boolean {
  return (
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Leans its content toward the pointer in 3D. Children marked with
 * `data-depth` rise toward the viewer. Touch screens and reduced motion get a flat card.
 */
export function TiltCard({ children, className, maxTilt = 7 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMove(event: PointerEvent<HTMLDivElement>) {
    const element = ref.current;
    if (!element || event.pointerType !== "mouse" || !canTilt()) return;
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    element.style.setProperty("--tilt-x", `${(-y * maxTilt).toFixed(2)}deg`);
    element.style.setProperty("--tilt-y", `${(x * maxTilt).toFixed(2)}deg`);
    element.style.setProperty("--glare-x", `${((x + 0.5) * 100).toFixed(1)}%`);
    element.style.setProperty("--glare-y", `${((y + 0.5) * 100).toFixed(1)}%`);
    element.dataset.tilting = "true";
  }

  function handleLeave() {
    const element = ref.current;
    if (!element) return;
    element.style.setProperty("--tilt-x", "0deg");
    element.style.setProperty("--tilt-y", "0deg");
    delete element.dataset.tilting;
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={cn("tilt-card", className)}
    >
      {children}
    </div>
  );
}
