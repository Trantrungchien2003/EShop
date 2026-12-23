import type { ReactNode } from "react";
import { cn } from "cn";

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  /** Retained for API compatibility; cards now stay flat with subtle hover elevation. */
  maxTilt?: number;
};

/**
 * Clean flat card wrapper. Hover border and subtle shadow live in `.tilt-card` CSS.
 */
export function TiltCard({ children, className }: TiltCardProps) {
  return <div className={cn("tilt-card", className)}>{children}</div>;
}
