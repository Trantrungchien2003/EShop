import type { Role } from "@/lib/auth/roles";

import type { CreatedStaffAccount, ResetPasswordResponse } from "../types";

export type StaffActionResult<T = undefined> =
  | { status: "saved"; data: T }
  | { status: "duplicate"; fields: string[] }
  | { status: "lastAdministrator" }
  | { status: "invalid"; errors: Record<string, string[]> }
  | { status: "signedOut" | "forbidden" | "notFound" | "failed" };

async function sendStaffRequest<T = undefined>(
  method: "POST" | "PUT",
  path: string,
  body?: unknown,
): Promise<StaffActionResult<T>> {
  try {
    const init: RequestInit =
      body === undefined
        ? { method }
        : {
            method,
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          };
    const response = await fetch(path, init);

    if (response.ok) {
      const text = await response.text();
      return {
        status: "saved",
        data: (text ? JSON.parse(text) : undefined) as T,
      };
    }

    if (response.status === 409) {
      const payload = (await response.json()) as {
        reason?: string;
        fields?: string[];
      };
      if (payload.reason === "lastAdministrator") {
        return { status: "lastAdministrator" };
      }
      return { status: "duplicate", fields: payload.fields ?? [] };
    }

    if (response.status === 400) {
      const payload = (await response.json()) as {
        errors?: Record<string, string[]>;
      };
      return { status: "invalid", errors: payload.errors ?? {} };
    }

    if (response.status === 401) return { status: "signedOut" };
    if (response.status === 403) return { status: "forbidden" };
    if (response.status === 404) return { status: "notFound" };
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

export function createStaffAccount(
  email: string,
  role: Role,
): Promise<StaffActionResult<CreatedStaffAccount>> {
  return sendStaffRequest<CreatedStaffAccount>("POST", "/api/admin/staff", {
    email,
    role,
  });
}

export function changeStaffRole(
  id: number,
  role: Role,
): Promise<StaffActionResult> {
  return sendStaffRequest("PUT", `/api/admin/staff/${id}/role`, { role });
}

export function lockStaffAccount(id: number): Promise<StaffActionResult> {
  return sendStaffRequest("POST", `/api/admin/staff/${id}/lock`);
}

export function unlockStaffAccount(id: number): Promise<StaffActionResult> {
  return sendStaffRequest("POST", `/api/admin/staff/${id}/unlock`);
}

export function resetStaffPassword(
  id: number,
): Promise<StaffActionResult<ResetPasswordResponse>> {
  return sendStaffRequest<ResetPasswordResponse>(
    "POST",
    `/api/admin/staff/${id}/reset-password`,
  );
}
