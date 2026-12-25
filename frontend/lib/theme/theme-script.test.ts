import { describe, expect, it } from "vitest";

import {
  DARK_SCHEME_QUERY,
  THEME_SCRIPT,
  THEME_STORAGE_KEY,
  resolveTheme,
} from "./theme-script";

type FakePage = {
  saved: string | null;
  prefersDark: boolean;
  storageThrows?: boolean;
  noMatchMedia?: boolean;
};

// Runs the inline script against a fake page and returns the data-theme it set.
function runScript(page: FakePage): string | undefined {
  const attributes: Record<string, string> = {};
  const document = {
    documentElement: {
      setAttribute: (name: string, value: string) => {
        attributes[name] = value;
      },
    },
  };
  const localStorage = {
    getItem: (key: string) => {
      if (page.storageThrows) throw new Error("blocked");
      return key === THEME_STORAGE_KEY ? page.saved : null;
    },
  };
  const window = page.noMatchMedia
    ? {}
    : {
        matchMedia: (query: string) => ({
          matches: query === DARK_SCHEME_QUERY && page.prefersDark,
        }),
      };
  new Function("document", "localStorage", "window", THEME_SCRIPT)(
    document,
    localStorage,
    window,
  );
  return attributes["data-theme"];
}

describe("resolveTheme", () => {
  it("keeps a saved choice whatever the device says", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("follows the device without a valid saved choice", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
    expect(resolveTheme("blue", true)).toBe("dark");
    expect(resolveTheme("", false)).toBe("light");
  });
});

describe("THEME_SCRIPT", () => {
  it("agrees with resolveTheme in every case", () => {
    for (const saved of [null, "light", "dark", "other"]) {
      for (const prefersDark of [false, true]) {
        expect(runScript({ saved, prefersDark })).toBe(
          resolveTheme(saved, prefersDark),
        );
      }
    }
  });

  it("still follows the device when storage is blocked", () => {
    expect(
      runScript({ saved: null, prefersDark: true, storageThrows: true }),
    ).toBe("dark");
  });

  it("falls back to light without matchMedia", () => {
    expect(
      runScript({ saved: null, prefersDark: true, noMatchMedia: true }),
    ).toBe("light");
  });
});
