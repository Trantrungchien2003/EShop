import type { Locale } from "@/lib/i18n/locales";

const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const VIETNAM_OFFSET = "+07:00";

const ENGLISH_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function getVietnamParts(iso: string) {
  // Shift the UTC timestamp by +7 hours so UTC getters always read Vietnam time,
  // regardless of the computer's time zone.
  const shifted = new Date(Date.parse(iso) + VIETNAM_OFFSET_MS);
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    year: String(shifted.getUTCFullYear()).padStart(4, "0"),
    monthIndex: shifted.getUTCMonth(),
    month: pad(shifted.getUTCMonth() + 1),
    dayNumber: shifted.getUTCDate(),
    day: pad(shifted.getUTCDate()),
    hour: pad(shifted.getUTCHours()),
    minute: pad(shifted.getUTCMinutes()),
  };
}

/** Formats an ISO timestamp in Vietnam time (UTC+7), e.g. "14:05 21/12/2026". */
export function formatVietnamTime(iso: string): string {
  const { year, month, day, hour, minute } = getVietnamParts(iso);
  return `${hour}:${minute} ${day}/${month}/${year}`;
}

/**
 * Formats an ISO timestamp in Vietnam time (UTC+7) for customer display:
 * - vi: "16:00 21/03/2027"
 * - en: "16:00, 21 Mar 2027"
 * Uses a fixed English month table so the output does not depend on the server's locale.
 */
export function formatVietnamTimeForLocale(
  iso: string,
  locale: Locale,
): string {
  if (locale === "vi") return formatVietnamTime(iso);
  const { year, monthIndex, dayNumber, hour, minute } = getVietnamParts(iso);
  return `${hour}:${minute}, ${dayNumber} ${ENGLISH_MONTHS[monthIndex]} ${year}`;
}

/** Converts an ISO timestamp to the "YYYY-MM-DDTHH:mm" value used by datetime-local inputs. */
export function toVietnamInput(iso: string): string {
  const { year, month, day, hour, minute } = getVietnamParts(iso);
  return `${year}-${month}-${day}T${hour}:${minute}`;
}

/** Converts a datetime-local value in Vietnam time to an ISO timestamp with +07:00. */
export function fromVietnamInput(value: string): string {
  return value.length === 16
    ? `${value}:00${VIETNAM_OFFSET}`
    : `${value}${VIETNAM_OFFSET}`;
}
