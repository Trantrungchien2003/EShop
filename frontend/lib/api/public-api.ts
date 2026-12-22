import "server-only";

import { connection } from "next/server";

import { API_URL } from "@/lib/api-url";

/** Reads public catalog data without cookies. Null on 404, throws on other errors. */
export async function getFromPublicApi<T>(path: string): Promise<T | null> {
  await connection();
  const response = await fetch(`${API_URL}${path}`);
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`The API answered ${response.status} to ${path}.`);
  }
  return response.json();
}

/** Posts JSON to a public API endpoint without cookies. Null on 404, throws on other errors. */
export async function postToPublicApi<T>(
  path: string,
  body: unknown,
): Promise<T | null> {
  await connection();
  const response = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`The API answered ${response.status} to ${path}.`);
  }
  return response.json();
}
