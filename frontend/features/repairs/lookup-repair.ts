import type {
  RepairStatus,
  RepairTrackingEvent,
  RepairTrackingInfo,
} from "./types";

const VALID_REPAIR_STATUSES: readonly RepairStatus[] = [
  "received",
  "checking",
  "repairing",
  "ready",
  "returned",
  "rejected",
  "cancelled",
];

export type RepairLookupResult =
  | { status: "found"; ticket: RepairTrackingInfo }
  | { status: "notFound" }
  | { status: "tooManyRequests" }
  | { status: "failed" };

export function isRepairStatus(value: unknown): value is RepairStatus {
  return (
    typeof value === "string" &&
    VALID_REPAIR_STATUSES.some((status) => status === value)
  );
}

function isTrackingEvent(value: unknown): value is RepairTrackingEvent {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return isRepairStatus(record.status) && typeof record.createdAt === "string";
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isNullableBoolean(value: unknown): value is boolean | null {
  return value === null || typeof value === "boolean";
}

function isRepairTrackingInfo(value: unknown): value is RepairTrackingInfo {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record.code === "string" &&
    isRepairStatus(record.status) &&
    typeof record.createdAt === "string" &&
    typeof record.updatedAt === "string" &&
    isNullableString(record.productName) &&
    isNullableString(record.productText) &&
    isNullableString(record.serialNumber) &&
    isNullableBoolean(record.isUnderWarranty) &&
    Array.isArray(record.history) &&
    record.history.every(isTrackingEvent)
  );
}

/** Parses the HTTP status and JSON body returned by POST /api/repairs/lookup. */
export function parseRepairLookupResponse(
  status: number,
  body: unknown,
): RepairLookupResult {
  if (status === 200 && isRepairTrackingInfo(body)) {
    return { status: "found", ticket: body };
  }
  if (status === 404) {
    return { status: "notFound" };
  }
  if (status === 429) {
    return { status: "tooManyRequests" };
  }
  return { status: "failed" };
}

/** Looks up a repair ticket via POST /api/repairs/lookup so code and phone never enter a URL. */
export async function lookupRepair(params: {
  code: string;
  phone: string;
  signal?: AbortSignal;
}): Promise<RepairLookupResult> {
  try {
    const response = await fetch("/api/repairs/lookup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        code: params.code.trim(),
        phone: params.phone.trim(),
      }),
      signal: params.signal,
    });

    let body: unknown = null;
    try {
      const text = await response.text();
      body = text ? JSON.parse(text) : null;
    } catch {
      body = null;
    }

    return parseRepairLookupResponse(response.status, body);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return { status: "failed" };
  }
}
