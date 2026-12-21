import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { API_URL } from "@/lib/api-url";

import type { CurrentUser } from "./roles";
import { SESSION_COOKIE } from "./session-cookie";
import { SIGN_IN_PATH } from "./sign-in-url";

/** Asks the API who is signed in, once per request. Null when nobody is. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const sessionCookies = (await cookies())
    .getAll()
    .filter(({ name }) => name.startsWith(SESSION_COOKIE));
  if (sessionCookies.length === 0) return null;

  const response = await fetch(`${API_URL}/api/auth/me`, {
    headers: {
      cookie: sessionCookies
        .map(({ name, value }) => `${name}=${value}`)
        .join("; "),
    },
  });
  if (response.status === 401) return null;
  if (!response.ok) {
    throw new Error(`The API answered ${response.status} to /api/auth/me.`);
  }
  return response.json();
});

/**
 * Sends everyone but staff to the sign-in page. Call it in every admin page, not only in the layout: Next.js
 * does not run a layout again when moving between its pages. The API still checks each request itself.
 */
export async function requireStaff(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.roles.length === 0) redirect(SIGN_IN_PATH);
  return user;
}
