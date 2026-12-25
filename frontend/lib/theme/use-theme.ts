"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

import type { Theme } from "./theme-script";
import {
  applyResolvedTheme,
  getServerSnapshot,
  getSnapshot,
  subscribe,
} from "./theme-store";

export { setTheme } from "./theme-store";

/**
 * The theme on <html>, or null while the server renders and during hydration, when it is not known yet. Draw what
 * must be right on the first paint from `[data-theme]` in CSS instead of from this value.
 */
export function useTheme(): Theme | null {
  // Development's Strict Mode remount clears the attribute the inline script set on <html>; put it back before paint.
  useLayoutEffect(() => {
    applyResolvedTheme();
  }, []);
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
