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
