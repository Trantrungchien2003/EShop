export const REPORTS_PATH = "/admin/reports";
export const MAX_REPORT_DAYS = 366;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export type ReportFilters = {
  from: string;
  to: string;
};

export type ReportPresetKey =
  "last7Days" | "last30Days" | "thisMonth" | "lastMonth";

export type ReportPreset = {
  key: ReportPresetKey;
  label: string;
  from: string;
  to: string;
};

type SearchParams = Record<string, string | string[] | undefined>;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function formatUtcDate(date: Date): string {
  return `${String(date.getUTCFullYear()).padStart(4, "0")}-${pad2(
    date.getUTCMonth() + 1,
  )}-${pad2(date.getUTCDate())}`;
}

function parseCalendarDateUtcMs(value: string): number | null {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null;

  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return date.getTime();
}

/**
 * Reads the report date range from the address bar.
 * Returns both values only when both are valid calendar dates with from <= to
 * and a period of at most 366 days; otherwise returns empty strings for the API default.
 */
export function readReportFilters(params: SearchParams): ReportFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };

  const from = read("from");
  const to = read("to");
  if (!from || !to) return { from: "", to: "" };

  const fromMs = parseCalendarDateUtcMs(from);
  const toMs = parseCalendarDateUtcMs(to);
  if (fromMs === null || toMs === null || fromMs > toMs) {
    return { from: "", to: "" };
  }

  const dayCount = Math.round((toMs - fromMs) / MS_PER_DAY) + 1;
  if (dayCount > MAX_REPORT_DAYS) {
    return { from: "", to: "" };
  }

  return { from, to };
}

/** Builds the query string shared by /admin/reports and GET /api/admin/reports/sales. */
export function toReportQueryString({ from, to }: ReportFilters): string {
  if (!from || !to) return "";
  const query = new URLSearchParams();
  query.set("from", from);
  query.set("to", to);
  return `?${query}`;
}

/** Returns "YYYY-MM-DD" for the given instant in Vietnam time (UTC+7). */
export function getVietnamToday(now: Date): string {
  const shifted = new Date(now.getTime() + VIETNAM_OFFSET_MS);
  return formatUtcDate(shifted);
}

/** Builds preset date ranges anchored to the given YYYY-MM-DD Vietnam date. */
export function getReportPresets(today: string): ReportPreset[] {
  const todayMs = parseCalendarDateUtcMs(today);
  if (todayMs === null) return [];

  const todayDate = new Date(todayMs);
  const year = todayDate.getUTCFullYear();
  const monthIndex = todayDate.getUTCMonth();

  const last7From = formatUtcDate(new Date(todayMs - 6 * MS_PER_DAY));
  const last30From = formatUtcDate(new Date(todayMs - 29 * MS_PER_DAY));
  const thisMonthFrom = formatUtcDate(new Date(Date.UTC(year, monthIndex, 1)));
  const lastMonthFrom = formatUtcDate(
    new Date(Date.UTC(year, monthIndex - 1, 1)),
  );
  const lastMonthTo = formatUtcDate(new Date(Date.UTC(year, monthIndex, 0)));

  return [
    { key: "last7Days", label: "7 ngày qua", from: last7From, to: today },
    { key: "last30Days", label: "30 ngày qua", from: last30From, to: today },
    { key: "thisMonth", label: "Tháng này", from: thisMonthFrom, to: today },
    {
      key: "lastMonth",
      label: "Tháng trước",
      from: lastMonthFrom,
      to: lastMonthTo,
    },
  ];
}

/** Formats "YYYY-MM-DD" as "dd/MM/yyyy". */
export function formatVietnameseDate(isoDate: string): string {
  const match = ISO_DATE_PATTERN.exec(isoDate);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}
