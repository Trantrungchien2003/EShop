import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { API_URL } from "@/lib/api-url";
import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { SIGN_IN_PATH } from "@/lib/auth/sign-in-url";

/** Calls the API as the person who opened the page. Null when there is no session cookie. */
export async function fetchWithSession(path: string): Promise<Response | null> {
  const sessionCookies = (await cookies())
    .getAll()
    .filter(({ name }) => name.startsWith(SESSION_COOKIE));
  if (sessionCookies.length === 0) return null;

  return fetch(`${API_URL}${path}`, {
    headers: {
      cookie: sessionCookies
        .map(({ name, value }) => `${name}=${value}`)
        .join("; "),
    },
  });
}

/** Reads data for an admin page. Null when it does not exist. */
export async function getFromApi<T>(path: string): Promise<T | null> {
  const response = await fetchWithSession(path);
  if (!response || response.status === 401) redirect(SIGN_IN_PATH);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`The API answered ${response.status} to ${path}.`);
  }
  return response.json();
}
