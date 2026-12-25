export const EFFECTS_STORAGE_KEY = "admin-sign-in-effects";

export type EffectsPreference = "on" | "off";

const PIXELS_PER_STAR = 9000;
const MIN_STAR_COUNT = 60;
const MAX_STAR_COUNT = 220;

/** Returns the number of stars for a viewport (~1 per 9000 px², clamped to 60..220). */
export function getStarCount(width: number, height: number): number {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return MIN_STAR_COUNT;
  }

  const count = Math.round((width * height) / PIXELS_PER_STAR);
  return Math.min(MAX_STAR_COUNT, Math.max(MIN_STAR_COUNT, count));
}

/** Decides whether the backdrop should animate from the saved preference and OS setting. */
export function shouldAnimate(
  saved: string | null,
  prefersReducedMotion: boolean,
): boolean {
  if (saved === "on") return true;
  if (saved === "off") return false;
  return !prefersReducedMotion;
}

/**
 * Decides what the effects button saves. Turning the effects off is always remembered. Turning them on is remembered
 * only against a reduced-motion setting; otherwise the saved choice is forgotten, so a reduced-motion setting turned on
 * later still stops the background.
 */
export function getPreferenceAfterToggle(
  isAnimated: boolean,
  prefersReducedMotion: boolean,
): EffectsPreference | null {
  if (isAnimated) return "off";
  return prefersReducedMotion ? "on" : null;
}
