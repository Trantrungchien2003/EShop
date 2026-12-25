/** How long each product leads the sale banner before the next one slides in. */
export const SALE_STRIP_STEP_MS = 2500;

/** After a swipe, scroll or tap, the banner waits this long before moving on again. */
export const SALE_STRIP_IDLE_MS = 4000;

/** More products than this make the banner move; up to this many simply stand side by side. */
export const SALE_STRIP_STILL_MAX = 4;

export type SaleStripAutoplayState = {
  /** The products are wider than the banner, so some are out of sight. */
  overflows: boolean;
  isHovered: boolean;
  hasFocus: boolean;
  isPageHidden: boolean;
};

/** The banner moves only while products are out of sight and nobody is reading or using it. */
export function shouldAutoplaySaleStrip(
  state: SaleStripAutoplayState,
): boolean {
  return (
    state.overflows &&
    !state.isHovered &&
    !state.hasFocus &&
    !state.isPageHidden
  );
}

/**
 * The product at the left edge, counted in the original list: the row holds the
 * products twice so it can loop, and a copy leads like its original.
 */
export function getLeadIndex(
  scrollLeft: number,
  step: number,
  count: number,
): number {
  if (step <= 0 || count <= 0) return 0;
  return Math.max(0, Math.round(scrollLeft / step)) % count;
}

/**
 * Where the next step starts and ends, in card positions. When a copy leads,
 * the row first jumps to the same product in the original list, which looks
 * identical, so it can keep sliding left without ever running back.
 */
export function getNextStep(
  scrollLeft: number,
  step: number,
  count: number,
): { from: number | null; to: number } {
  const position = step > 0 ? Math.max(0, Math.round(scrollLeft / step)) : 0;
  if (position >= count) {
    const from = position - count;
    return { from, to: from + 1 };
  }
  return { from: null, to: position + 1 };
}
