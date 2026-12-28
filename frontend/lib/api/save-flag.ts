import { saveToApi, type SaveResult } from "./save-to-api";

/** Reads from the browser with the same answers as saveToApi, for changes that need the current values first. */
export async function readFromApi<T>(path: string): Promise<SaveResult<T>> {
  try {
    const response = await fetch(path, { cache: "no-store" });
    if (response.ok) return { status: "saved", data: await response.json() };
    if (response.status === 401) return { status: "signedOut" };
    if (response.status === 403) return { status: "forbidden" };
    if (response.status === 404) return { status: "notFound" };
  } catch {
    // The same answer as a server error.
  }
  return { status: "failed" };
}

/**
 * Turns one setting of a saved item on or off from a list. The API saves whole items, so this sends back what it has
 * just read, with its version when it has one: a change made elsewhere is refused instead of lost.
 */
export async function saveFlag(
  path: string,
  field: "isActive" | "isPublished",
  value: boolean,
): Promise<SaveResult> {
  const item = await readFromApi<Record<string, unknown>>(path);
  if (item.status !== "saved" || !item.data) return item;
  if (item.data[field] === value) return { status: "saved" };
  return saveToApi("PUT", path, { ...item.data, [field]: value });
}
