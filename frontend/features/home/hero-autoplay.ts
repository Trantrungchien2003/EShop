/** How long a banner slide stays before the next one slides in on its own. */
export const HERO_AUTOPLAY_MS = 5000;

export type HeroAutoplayState = {
  slideCount: number;
  /** The visitor pressed the pause button. */
  isStopped: boolean;
  /** The pointer rests on the banner. */
  isHovered: boolean;
  /** Keyboard focus is inside the banner. */
  hasFocus: boolean;
  /** The browser tab is in the background. */
  isPageHidden: boolean;
};

/**
 * The banner moves on by itself only while nobody is reading or using it:
 * never under the pointer or keyboard focus, after the pause button, or in a
 * background tab.
 */
export function shouldAutoplay(state: HeroAutoplayState): boolean {
  return (
    state.slideCount > 1 &&
    !state.isStopped &&
    !state.isHovered &&
    !state.hasFocus &&
    !state.isPageHidden
  );
}
