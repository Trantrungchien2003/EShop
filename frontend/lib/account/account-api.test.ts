import { afterEach, describe, expect, it, vi } from "vitest";

import { confirmEmail, register, resendConfirmationEmail } from "./account-api";
import type { Customer } from "./types";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("account-api", () => {
  it("sends language when registering and returns Customer with emailConfirmed", async () => {
    const created: Customer = {
      resellerLevel: null,
      fullName: "Nguyen Van A",
      email: "buyer@example.com",
      phone: null,
      emailConfirmed: false,
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(created), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await register({
      fullName: "Nguyen Van A",
      email: "buyer@example.com",
      phone: "   ",
      password: "a-very-long-test-password",
      hasConsented: true,
      rememberMe: false,
      language: "en",
    });

    expect(result).toEqual({ status: "ok", data: created });
    expect(fetchMock).toHaveBeenCalledWith("/api/account/register", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fullName: "Nguyen Van A",
        email: "buyer@example.com",
        phone: null,
        password: "a-very-long-test-password",
        hasConsented: true,
        rememberMe: false,
        language: "en",
      }),
    });
  });

  it("handles 204, 400, 429 and 500 when confirming an email", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ errors: { token: ["invalidToken"] } }), {
          status: 400,
          headers: { "content-type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    const payload = { email: "buyer@example.com", token: "tok-123" };

    expect(await confirmEmail(payload)).toEqual({
      status: "ok",
      data: undefined,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/account/confirm-email", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });

    expect(await confirmEmail(payload)).toEqual({
      status: "invalid",
      errors: { token: ["invalidToken"] },
    });
    expect(await confirmEmail(payload)).toEqual({ status: "tooManyRequests" });
    expect(await confirmEmail(payload)).toEqual({ status: "failed" });
  });

  it("handles 204, 401, 429 and 500 when resending a confirmation email", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(new Response(null, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    expect(await resendConfirmationEmail({ language: "vi" })).toEqual({
      status: "ok",
      data: undefined,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/account/confirm-email/resend",
      {
        method: "POST",
        cache: "no-store",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ language: "vi" }),
      },
    );

    expect(await resendConfirmationEmail({ language: "vi" })).toEqual({
      status: "unauthorized",
    });
    expect(await resendConfirmationEmail({ language: "vi" })).toEqual({
      status: "tooManyRequests",
    });
    expect(await resendConfirmationEmail({ language: "vi" })).toEqual({
      status: "failed",
    });
  });
});
