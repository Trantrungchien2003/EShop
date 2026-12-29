import { describe, expect, it } from "vitest";

import { getSecurityHeaders } from "./security-headers";

const keys = (isProduction: boolean) =>
  getSecurityHeaders(isProduction).map((header) => header.key);

describe("getSecurityHeaders", () => {
  it("forbids framing and file sniffing everywhere", () => {
    const headers = getSecurityHeaders(false);

    expect(headers).toContainEqual({ key: "X-Frame-Options", value: "DENY" });
    expect(headers).toContainEqual({
      key: "X-Content-Type-Options",
      value: "nosniff",
    });
    expect(
      headers.find((header) => header.key === "Content-Security-Policy")?.value,
    ).toContain("frame-ancestors 'none'");
  });

  it("asks for HTTPS only in production", () => {
    expect(keys(false)).not.toContain("Strict-Transport-Security");
    expect(keys(true)).toContain("Strict-Transport-Security");
  });

  it("keeps only a demo out of search results", () => {
    expect(keys(true)).not.toContain("X-Robots-Tag");
    expect(getSecurityHeaders(true, true)).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex, nofollow",
    });
  });
});
