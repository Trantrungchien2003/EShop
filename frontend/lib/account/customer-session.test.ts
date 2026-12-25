import { afterEach, describe, expect, it, vi } from "vitest";

import type { Customer } from "./types";

const SAMPLE_CUSTOMER: Customer = {
  resellerLevel: null,
  fullName: "Nguyễn Văn A",
  email: "customer@example.com",
  phone: "0912345678",
  emailConfirmed: true,
};

afterEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
});

describe("customer-session", () => {
  it("does not fetch when imported on the server", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const sessionModule = await import("./customer-session");

    expect(fetchMock).not.toHaveBeenCalled();
    expect(sessionModule.getCustomerSessionServerSnapshot()).toEqual({
      status: "loading",
    });
    expect(sessionModule.getCustomerSessionSnapshot()).toEqual({
      status: "loading",
    });
  });

  it("starts fetching on browser module load and reuses that single request on subscribe", async () => {
    let resolveFetch!: (response: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetchMock);

    const sessionModule = await import("./customer-session");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/account/me", {
      cache: "no-store",
    });

    const listener = vi.fn();
    const unsubscribe = sessionModule.subscribeCustomerSession(listener);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    resolveFetch(
      new Response(JSON.stringify(SAMPLE_CUSTOMER), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await vi.waitFor(() => {
      expect(sessionModule.getCustomerSessionSnapshot()).toEqual({
        status: "signedIn",
        customer: SAMPLE_CUSTOMER,
      });
    });

    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("treats a failed browser request as a guest", async () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("Offline"))),
    );

    const sessionModule = await import("./customer-session");

    await vi.waitFor(() => {
      expect(sessionModule.getCustomerSessionSnapshot()).toEqual({
        status: "guest",
      });
    });
  });

  it("marks the matching signed-in customer as confirmed and refreshes from the API", async () => {
    const unconfirmed: Customer = {
      ...SAMPLE_CUSTOMER,
      emailConfirmed: false,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(unconfirmed), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(SAMPLE_CUSTOMER), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetchMock);

    const sessionModule = await import("./customer-session");

    await vi.waitFor(() => {
      expect(sessionModule.getCustomerSessionSnapshot()).toEqual({
        status: "signedIn",
        customer: unconfirmed,
      });
    });

    sessionModule.markEmailConfirmed("CUSTOMER@example.com");

    expect(sessionModule.getCustomerSessionSnapshot()).toEqual({
      status: "signedIn",
      customer: SAMPLE_CUSTOMER,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
