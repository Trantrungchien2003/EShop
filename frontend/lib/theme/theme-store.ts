import {
  DARK_SCHEME_QUERY,
  THEME_STORAGE_KEY,
  resolveTheme,
  type Theme,
} from "./theme-script";

const THEME_CHANGE_EVENT = "shop:theme-change";

// After localStorage refuses a write (full or blocked), the choice lives here, so the switch still works.
let memoryTheme: Theme | null = null;
let isStorageRefused = false;

export function resetThemeStoreForTests(): void {
  memoryTheme = null;
  isStorageRefused = false;
}

function readSavedTheme(): string | null {
  if (isStorageRefused) return memoryTheme;
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return memoryTheme;
  }
}

function prefersDarkScheme(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia(DARK_SCHEME_QUERY).matches
  );
}

function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
}

export function applyResolvedTheme(): void {
  applyTheme(resolveTheme(readSavedTheme(), prefersDarkScheme()));
}

/** Switches the theme of every page of this browser and remembers it. */
export function setTheme(theme: Theme): void {
  memoryTheme = theme;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    isStorageRefused = false;
  } catch {
    isStorageRefused = true;
  }
  applyTheme(theme);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

export function subscribe(listener: () => void): () => void {
  // Another tab saved a choice, or the device's colour scheme changed while nothing is saved.
  const handleOutsideChange = () => {
    applyResolvedTheme();
    listener();
  };
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
    // Another tab could write, so storage works again; its choice (none after a clear) replaces the one in memory.
    isStorageRefused = false;
    memoryTheme =
      event.newValue === "light" || event.newValue === "dark"
        ? event.newValue
        : null;
    handleOutsideChange();
  };
  const mediaQuery =
    typeof window.matchMedia === "function"
      ? window.matchMedia(DARK_SCHEME_QUERY)
      : null;

  window.addEventListener(THEME_CHANGE_EVENT, listener);
  window.addEventListener("storage", handleStorage);
  mediaQuery?.addEventListener("change", handleOutsideChange);
  // A change between the first paint and this subscription sent no event to anyone: catch up once.
  handleOutsideChange();

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, listener);
    window.removeEventListener("storage", handleStorage);
    mediaQuery?.removeEventListener("change", handleOutsideChange);
  };
}

export function getSnapshot(): Theme {
  return document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

export function getServerSnapshot(): Theme | null {
  return null;
}
