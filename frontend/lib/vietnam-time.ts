const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const VIETNAM_OFFSET = "+07:00";

function getVietnamParts(iso: string) {
  // Shift the UTC timestamp by +7 hours so UTC getters always read Vietnam time,
  // regardless of the computer's time zone.
  const shifted = new Date(Date.parse(iso) + VIETNAM_OFFSET_MS);
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    year: String(shifted.getUTCFullYear()).padStart(4, "0"),
    month: pad(shifted.getUTCMonth() + 1),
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
