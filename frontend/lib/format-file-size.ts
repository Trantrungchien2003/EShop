import type { Locale } from "@/lib/i18n/locales";

const FORMATTERS: Record<Locale, Intl.NumberFormat> = {
  vi: new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }),
  en: new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }),
};

const KB = 1024;
const MB = 1024 * 1024;

/** 512 becomes "512 B", 1536 becomes "1,5 KB" (vi) or "1.5 KB" (en), 5242880 becomes "5 MB". */
export function formatFileSize(bytes: number, locale: Locale = "vi"): string {
  const formatter = FORMATTERS[locale];
  if (bytes >= MB) {
    return `${formatter.format(bytes / MB)} MB`;
  }
  if (bytes >= KB) {
    return `${formatter.format(bytes / KB)} KB`;
  }
  return `${formatter.format(bytes)} B`;
}
