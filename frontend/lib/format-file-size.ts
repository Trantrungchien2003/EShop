const FORMATTER = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});

const KB = 1024;
const MB = 1024 * 1024;

/** 512 becomes "512 B", 1536 becomes "1,5 KB", 5242880 becomes "5 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes >= MB) {
    return `${FORMATTER.format(bytes / MB)} MB`;
  }
  if (bytes >= KB) {
    return `${FORMATTER.format(bytes / KB)} KB`;
  }
  return `${FORMATTER.format(bytes)} B`;
}
