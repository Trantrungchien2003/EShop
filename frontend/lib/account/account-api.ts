import type { Locale } from "@/lib/i18n/locales";
import type { OrderTracking } from "@/lib/orders/types";

import type { Customer, CustomerOrderSummary } from "./types";

export type AccountResult<T = undefined> =
  | { status: "ok"; data: T }
  /** Codes by field, for example { password: ["tooShort"] }. */
  | { status: "invalid"; errors: Record<string, string[]> }
  /** The fields whose value is already used: the email on registering. */
  | { status: "duplicate"; fields: string[] }
  /** A wrong email or password, or no session any more. */
  | { status: "unauthorized" }
  /** An order that does not exist or belongs to someone else. */
  | { status: "notFound" }
  | { status: "tooManyRequests" }
  | { status: "failed" };

async function callAccountApi<T = undefined>(
  method: "GET" | "POST" | "PUT",
  path: string,
  body?: unknown,
): Promise<AccountResult<T>> {
  try {
    const response = await fetch(`/api/account${path}`, {
      method,
      cache: "no-store",
      ...(body === undefined
        ? {}
        : {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
    if (response.ok) {
      const text = await response.text();
      return { status: "ok", data: (text ? JSON.parse(text) : undefined) as T };
    }
    if (response.status === 400) {
      const payload = (await response.json()) as {
        errors?: Record<string, string[]>;
      };
      return { status: "invalid", errors: payload.errors ?? {} };
    }
    if (response.status === 409) {
      const payload = (await response.json()) as { fields?: string[] };
      return { status: "duplicate", fields: payload.fields ?? [] };
    }
    if (response.status === 401) return { status: "unauthorized" };
    if (response.status === 404) return { status: "notFound" };
    if (response.status === 429) return { status: "tooManyRequests" };
    return { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}

export type RegisterInput = {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  hasConsented: boolean;
  rememberMe: boolean;
  language: Locale;
};

export function register(input: RegisterInput) {
  return callAccountApi<Customer>("POST", "/register", {
    ...input,
    phone: input.phone.trim() || null,
  });
}

export function signIn(input: {
  email: string;
  password: string;
  rememberMe: boolean;
}) {
  return callAccountApi<Customer>("POST", "/sign-in", input);
}

export function signOut() {
  return callAccountApi("POST", "/sign-out");
}

export function updateProfile(input: { fullName: string; phone: string }) {
  return callAccountApi<Customer>("PUT", "/profile", {
    fullName: input.fullName,
    phone: input.phone.trim() || null,
  });
}

export function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}) {
  return callAccountApi("PUT", "/password", input);
}

export function requestPasswordReset(input: {
  email: string;
  language: Locale;
}) {
  return callAccountApi("POST", "/forgot-password", input);
}

export function resetPassword(input: {
  email: string;
  token: string;
  newPassword: string;
}) {
  return callAccountApi("POST", "/reset-password", input);
}

export function confirmEmail(input: { email: string; token: string }) {
  return callAccountApi("POST", "/confirm-email", input);
}

export function resendConfirmationEmail(input: { language: Locale }) {
  return callAccountApi("POST", "/confirm-email/resend", input);
}

export function deleteAccount(input: { password: string }) {
  return callAccountApi("POST", "/delete", input);
}

export function getOrders() {
  return callAccountApi<CustomerOrderSummary[]>("GET", "/orders");
}

export function getOrder(code: string) {
  return callAccountApi<OrderTracking>(
    "GET",
    `/orders/${encodeURIComponent(code)}`,
  );
}
