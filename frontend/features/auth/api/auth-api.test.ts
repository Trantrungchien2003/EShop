import { afterEach, describe, expect, it, vi } from "vitest";

import {
  changePassword,
  signIn,
  signOut,
  type ChangePasswordResult,
  type SignInResult,
} from "./auth-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("signIn", () => {
  it.each<[number | "networkError", SignInResult]>([
    [200, "success"],
    [400, "wrongCredentials"],
    [401, "wrongCredentials"],
    [429, "tooManyAttempts"],
    [500, "failed"],
    ["networkError", "failed"],
  ])("maps %s to %s", async (outcome, expected) => {
    const fetchMock =
      outcome === "networkError"
        ? vi.fn().mockRejectedValue(new TypeError("Network error"))
        : vi.fn().mockResolvedValue(new Response(null, { status: outcome }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(signIn("admin@example.com", "secret")).resolves.toBe(expected);
  });

  it("sends credentials as JSON in a POST body, never in the URL", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    await signIn("admin@example.com", "s3cr3t!");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/sign-in");
    expect(url).not.toContain("admin@example.com");
    expect(url).not.toContain("s3cr3t!");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(
      JSON.stringify({ email: "admin@example.com", password: "s3cr3t!" }),
    );
  });
});

describe("signOut", () => {
  it("returns true for 204", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 204 })),
    );

    await expect(signOut()).resolves.toBe(true);
  });

  it("returns false for 500", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 500 })),
    );

    await expect(signOut()).resolves.toBe(false);
  });

  it("returns false when fetch rejects", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Network error")),
    );

    await expect(signOut()).resolves.toBe(false);
  });
});

describe("changePassword", () => {
  it("sends PUT /api/auth/password with JSON body and returns saved on 204", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      changePassword("old-password-123", "new-password-456"),
    ).resolves.toEqual({ status: "saved" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/password");
    expect(init.method).toBe("PUT");
    expect(init.body).toBe(
      JSON.stringify({
        currentPassword: "old-password-123",
        newPassword: "new-password-456",
      }),
    );
  });

  it("parses field errors on 400", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          errors: {
            currentPassword: ["wrongPassword"],
            newPassword: ["tooShort"],
          },
        }),
        {
          status: 400,
          headers: { "content-type": "application/problem+json" },
        },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(changePassword("wrong", "short")).resolves.toEqual({
      status: "invalid",
      errors: {
        currentPassword: ["wrongPassword"],
        newPassword: ["tooShort"],
      },
    });
  });

  it.each<[number | "networkError", ChangePasswordResult]>([
    [401, { status: "signedOut" }],
    [403, { status: "forbidden" }],
    [429, { status: "tooManyAttempts" }],
    [500, { status: "failed" }],
    ["networkError", { status: "failed" }],
  ])("maps %s to %o", async (outcome, expected) => {
    const fetchMock =
      outcome === "networkError"
        ? vi.fn().mockRejectedValue(new TypeError("Network error"))
        : vi.fn().mockResolvedValue(new Response(null, { status: outcome }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      changePassword("current-password", "new-password-123"),
    ).resolves.toEqual(expected);
  });
});
