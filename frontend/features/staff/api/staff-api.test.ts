import { afterEach, describe, expect, it, vi } from "vitest";

import {
  changeStaffRole,
  createStaffAccount,
  lockStaffAccount,
  resetStaffPassword,
  unlockStaffAccount,
} from "./staff-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createStaffAccount", () => {
  it("posts JSON and returns created account with password on 201", async () => {
    const created = {
      id: 7,
      email: "sales2@example.com",
      password: "GeneratedPassword123",
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(created), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createStaffAccount("sales2@example.com", "Sales"),
    ).resolves.toEqual({ status: "saved", data: created });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/admin/staff");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(
      JSON.stringify({ email: "sales2@example.com", role: "Sales" }),
    );
  });

  it("maps 409 duplicate email and 400 validation errors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ fields: ["email"] }), {
          status: 409,
          headers: { "content-type": "application/problem+json" },
        }),
      ),
    );
    await expect(
      createStaffAccount("dup@example.com", "Sales"),
    ).resolves.toEqual({ status: "duplicate", fields: ["email"] });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ errors: { email: ["invalid"] } }), {
          status: 400,
          headers: { "content-type": "application/problem+json" },
        }),
      ),
    );
    await expect(createStaffAccount("bad", "Sales")).resolves.toEqual({
      status: "invalid",
      errors: { email: ["invalid"] },
    });
  });
});

describe("staff account actions", () => {
  it("maps 409 lastAdministrator on role change and lock", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(JSON.stringify({ reason: "lastAdministrator" }), {
            status: 409,
            headers: { "content-type": "application/problem+json" },
          }),
        ),
      ),
    );

    await expect(changeStaffRole(1, "Sales")).resolves.toEqual({
      status: "lastAdministrator",
    });
    await expect(lockStaffAccount(1)).resolves.toEqual({
      status: "lastAdministrator",
    });
  });

  it("sends PUT for role change and POST without body for lock, unlock, and reset", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ password: "NewPassword123456789" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(changeStaffRole(3, "Warehouse")).resolves.toEqual({
      status: "saved",
      data: undefined,
    });
    await expect(lockStaffAccount(3)).resolves.toEqual({
      status: "saved",
      data: undefined,
    });
    await expect(unlockStaffAccount(3)).resolves.toEqual({
      status: "saved",
      data: undefined,
    });
    await expect(resetStaffPassword(3)).resolves.toEqual({
      status: "saved",
      data: { password: "NewPassword123456789" },
    });

    expect(fetchMock.mock.calls[0]).toEqual([
      "/api/admin/staff/3/role",
      {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role: "Warehouse" }),
      },
    ]);
    expect(fetchMock.mock.calls[1]).toEqual([
      "/api/admin/staff/3/lock",
      { method: "POST" },
    ]);
    expect(fetchMock.mock.calls[2]).toEqual([
      "/api/admin/staff/3/unlock",
      { method: "POST" },
    ]);
    expect(fetchMock.mock.calls[3]).toEqual([
      "/api/admin/staff/3/reset-password",
      { method: "POST" },
    ]);
  });

  it.each([
    [401, "signedOut"],
    [403, "forbidden"],
    [404, "notFound"],
    [500, "failed"],
  ] as const)("maps %s to %s", async (status, expected) => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status })),
    );

    await expect(lockStaffAccount(9)).resolves.toEqual({ status: expected });
  });

  it("maps network error to failed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Network error")),
    );

    await expect(unlockStaffAccount(9)).resolves.toEqual({ status: "failed" });
  });
});
