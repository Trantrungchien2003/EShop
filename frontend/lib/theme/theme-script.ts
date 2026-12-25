export const THEME_STORAGE_KEY = "theme";
export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

export type Theme = "light" | "dark";

/** A saved choice wins; without one, the device's colour scheme decides. */
export function resolveTheme(
  saved: string | null,
  prefersDark: boolean,
): Theme {
  if (saved === "light" || saved === "dark") return saved;
  return prefersDark ? "dark" : "light";
}

/**
 * Runs in <head> while the browser parses the page, before the first paint (Next.js guide "Preventing flash before
 * hydration"), so a page never shows the other theme first and stays static. It sets `data-theme` on <html>, which the
 * CSS and Tailwind's `dark:` variant read. It repeats resolveTheme; a test keeps the two in step. Storage that throws
 * (blocked) still leaves the device's colour scheme.
 */
export const THEME_SCRIPT = `(function(){var s=null;try{s=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}var d=s==="dark"||(s!=="light"&&typeof window.matchMedia==="function"&&window.matchMedia(${JSON.stringify(DARK_SCHEME_QUERY)}).matches);document.documentElement.setAttribute("data-theme",d?"dark":"light")})()`;
