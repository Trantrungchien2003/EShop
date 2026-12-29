import { afterEach, describe, expect, it, vi } from "vitest";

import { isDemoMode } from "./demo-mode";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isDemoMode", () => {
  it("is off unless DEMO_MODE is exactly true", () => {
    vi.stubEnv("DEMO_MODE", undefined);
    expect(isDemoMode()).toBe(false);
    vi.stubEnv("DEMO_MODE", "false");
    expect(isDemoMode()).toBe(false);
    vi.stubEnv("DEMO_MODE", "true");
    expect(isDemoMode()).toBe(true);
  });
});
