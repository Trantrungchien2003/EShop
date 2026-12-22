export type CategoryIconName =
  | "printer"
  | "scan-barcode"
  | "monitor-smartphone"
  | "tablet-smartphone"
  | "archive"
  | "package";

export type CategoryCutout = {
  src: string;
  width: number;
  height: number;
};

const CUTOUTS: Record<
  Exclude<CategoryIconName, "tablet-smartphone" | "package">,
  CategoryCutout
> = {
  printer: {
    src: "/images/home/ocpp-80a.webp",
    width: 626,
    height: 652,
  },
  "scan-barcode": {
    src: "/images/home/ocbs-w289.webp",
    width: 333,
    height: 720,
  },
  "monitor-smartphone": {
    src: "/images/home/pos-1528.webp",
    width: 653,
    height: 677,
  },
  archive: {
    src: "/images/home/ecd-410g.webp",
    width: 720,
    height: 691,
  },
};

/** Maps a category slug (Vietnamese or English) to its lucide icon key. */
export function getCategoryIconName(slug: string): CategoryIconName {
  const normalized = slug.trim().toLowerCase();

  if (
    normalized === "thermal-printers" ||
    normalized === "may-in-nhiet" ||
    normalized.includes("printer") ||
    normalized.includes("may-in")
  ) {
    return "printer";
  }

  if (
    normalized === "barcode-scanners" ||
    normalized === "may-quet-ma-vach" ||
    normalized.includes("barcode") ||
    normalized.includes("scanner") ||
    normalized.includes("quet")
  ) {
    return "scan-barcode";
  }

  // Check handheld / PDA before desktop POS so "may-pos-cam-tay-va-pda" matches handheld.
  if (
    normalized === "handheld-pos-and-pda" ||
    normalized === "may-pos-cam-tay-va-pda" ||
    normalized.includes("handheld") ||
    normalized.includes("cam-tay") ||
    normalized.includes("pda")
  ) {
    return "tablet-smartphone";
  }

  if (
    normalized === "pos-machines" ||
    normalized === "may-pos-ban-hang" ||
    normalized.includes("pos")
  ) {
    return "monitor-smartphone";
  }

  if (
    normalized === "cash-drawers" ||
    normalized === "ngan-keo-dung-tien" ||
    normalized.includes("drawer") ||
    normalized.includes("ngan-keo")
  ) {
    return "archive";
  }

  return "package";
}

/** Returns the fixed cut-out art in public/images/home/ when one matches the category. */
export function getCategoryCutout(
  slugs: readonly string[],
): CategoryCutout | null {
  for (const slug of slugs) {
    const icon = getCategoryIconName(slug);
    if (icon !== "tablet-smartphone" && icon !== "package") {
      return CUTOUTS[icon];
    }
  }
  return null;
}
