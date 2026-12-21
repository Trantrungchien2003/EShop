export const IMAGE_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const MAX_IMAGES = 20;

export const DOWNLOAD_EXTENSIONS = [
  ".zip",
  ".rar",
  ".7z",
  ".exe",
  ".msi",
  ".pdf",
];
export const MAX_DOWNLOAD_BYTES = 200 * 1024 * 1024;
export const MAX_DOWNLOADS = 20;

type FileInfo = {
  name: string;
  size: number;
};

type FileRule = {
  extensions: readonly string[];
  allowedLabel: string;
  maxBytes: number;
  maxLabel: string;
};

const IMAGE_RULE: FileRule = {
  extensions: IMAGE_EXTENSIONS,
  allowedLabel: "JPG, PNG hoặc WebP",
  maxBytes: MAX_IMAGE_BYTES,
  maxLabel: "5 MB",
};

const DOWNLOAD_RULE: FileRule = {
  extensions: DOWNLOAD_EXTENSIONS,
  allowedLabel: "ZIP, RAR, 7Z, EXE, MSI hoặc PDF",
  maxBytes: MAX_DOWNLOAD_BYTES,
  maxLabel: "200 MB",
};

export function findImageProblem(file: FileInfo): string | null {
  return findFileProblem(file, IMAGE_RULE);
}

export function findDownloadProblem(file: FileInfo): string | null {
  return findFileProblem(file, DOWNLOAD_RULE);
}

function findFileProblem(file: FileInfo, rule: FileRule): string | null {
  const dot = file.name.lastIndexOf(".");
  const extension = dot > 0 ? file.name.slice(dot).toLowerCase() : "";
  if (!rule.extensions.includes(extension)) {
    return `${file.name}: chỉ chấp nhận tệp ${rule.allowedLabel}.`;
  }
  if (file.size === 0) {
    return `${file.name}: tệp trống.`;
  }
  if (file.size > rule.maxBytes) {
    return `${file.name}: tệp lớn hơn ${rule.maxLabel}.`;
  }
  return null;
}
