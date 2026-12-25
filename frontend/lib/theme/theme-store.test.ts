import { afterEach, describe, expect, it, vi } from "vitest";

import { DARK_SCHEME_QUERY, THEME_STORAGE_KEY } from "./theme-script";
import {
  applyResolvedTheme,
  getServerSnapshot,
  getSnapshot,
  resetThemeStoreForTests,
  setTheme,
  subscribe,
} from "./theme-store";

function fakePage(prefersDark = false) {
  const attributes = new Map<string, string>();
  const documentElement = {
    setAttribute(name: string, value: string) {
      attributes.set(name, value);
    },
    getAttribute: (name: string) => attributes.get(name) ?? null,
  };
  const saved = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: vi.fn((key: string, value: string) => {
      saved.set(key, value);
    }),
  };
  const media = Object.assign(new EventTarget(), { matches: prefersDark });
  const window = Object.assign(new EventTarget(), {
    localStorage,
    matchMedia: (query: string) => (query === DARK_SCHEME_QUERY ? media : null),
  });
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", { documentElement });

  return {
    saved,
    refuseNextWrite() {
      localStorage.setItem.mockImplementationOnce(() => {
        throw new Error("Storage full");
      });
    },
    changeDevice(dark: boolean) {
      media.matches = dark;
      media.dispatchEvent(new Event("change"));
    },
    changeInOtherTab(key: string | null, newValue: string | null) {
      // Storage already reflects the change when the event arrives.
      if (key === null) saved.clear();
      else if (newValue === null) saved.delete(key);
      else saved.set(key, newValue);
      window.dispatchEvent(
        Object.assign(new Event("storage"), { key, newValue }),
      );
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetThemeStoreForTests();
});

describe("theme store", () => {
  it("returns null during server rendering", () => {
    expect(getServerSnapshot()).toBeNull();
  });

  it("follows the device from dark to light and back without a saved choice", () => {
    const page = fakePage(true);
    const listener = vi.fn();
    subscribe(listener);
    expect(getSnapshot()).toBe("dark");
    listener.mockClear();

    page.changeDevice(false);
    expect(getSnapshot()).toBe("light");
    page.changeDevice(true);
    expect(getSnapshot()).toBe("dark");
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it("keeps a saved choice across device changes", () => {
    const page = fakePage(true);
    page.saved.set(THEME_STORAGE_KEY, "light");
    subscribe(vi.fn());
    expect(getSnapshot()).toBe("light");
    page.changeDevice(false);
    page.changeDevice(true);
    expect(getSnapshot()).toBe("light");
  });

  it("saves and applies the theme before notifying subscribers", () => {
    const page = fakePage();
    const listener = vi.fn(getSnapshot);
    subscribe(listener);
    listener.mockClear();

    setTheme("dark");
    expect(page.saved.get(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveReturnedWith("dark");
  });

  it("applies and remembers the choice when storage refuses a write", () => {
    const page = fakePage();
    page.saved.set(THEME_STORAGE_KEY, "light");
    page.refuseNextWrite();
    setTheme("dark");
    expect(getSnapshot()).toBe("dark");
    expect(page.saved.get(THEME_STORAGE_KEY)).toBe("light");
    applyResolvedTheme();
    expect(getSnapshot()).toBe("dark");
  });

  it("uses storage again after another tab saves a choice", () => {
    const page = fakePage(true);
    const listener = vi.fn();
    subscribe(listener);
    page.refuseNextWrite();
    setTheme("dark");
    listener.mockClear();

    page.changeInOtherTab(THEME_STORAGE_KEY, "light");
    expect(getSnapshot()).toBe("light");
    expect(listener).toHaveBeenCalledOnce();
    page.saved.set(THEME_STORAGE_KEY, "dark");
    applyResolvedTheme();
    expect(getSnapshot()).toBe("dark");
  });

  it("follows the device again after another tab clears storage", () => {
    const page = fakePage();
    page.saved.set(THEME_STORAGE_KEY, "light");
    subscribe(vi.fn());
    page.refuseNextWrite();
    setTheme("dark");
    page.changeInOtherTab(null, null);
    expect(getSnapshot()).toBe("light");
    page.changeDevice(true);
    expect(getSnapshot()).toBe("dark");
    page.saved.set(THEME_STORAGE_KEY, "light");
    applyResolvedTheme();
    expect(getSnapshot()).toBe("light");
  });

  it("ignores storage events for other keys", () => {
    const page = fakePage();
    const listener = vi.fn();
    subscribe(listener);
    listener.mockClear();
    page.changeInOtherTab("language", "vi");
    expect(listener).not.toHaveBeenCalled();
  });

  it("catches up with a choice saved before subscribing", () => {
    const page = fakePage();
    applyResolvedTheme();
    page.saved.set(THEME_STORAGE_KEY, "dark");
    const listener = vi.fn(getSnapshot);
    subscribe(listener);
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(listener).toHaveReturnedWith("dark");
  });

  it("removes every listener on unsubscribe", () => {
    const page = fakePage();
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);
    unsubscribe();
    listener.mockClear();
    page.changeDevice(true);
    page.changeInOtherTab(THEME_STORAGE_KEY, "light");
    setTheme("dark");
    expect(listener).not.toHaveBeenCalled();
  });
});
