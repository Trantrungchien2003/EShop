export type CategoryIconName =
  | "printer"
  | "scan-barcode"
  | "monitor-smartphone"
  | "tablet-smartphone"
  | "archive"
  | "headphones"
  | "speaker"
  | "keyboard"
  | "mouse"
  | "battery-charging"
  | "package";

export type CategoryCutout = {
  src: string;
  width: number;
  height: number;
};

const CUTOUTS: Partial<Record<CategoryIconName, CategoryCutout>> = {
  printer: { src: "/images/home/ocpp-80a.webp", width: 626, height: 652 },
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
  archive: { src: "/images/home/ecd-410g.webp", width: 720, height: 691 },
  headphones: { src: "/images/home/ach-h70.webp", width: 565, height: 720 },
  speaker: { src: "/images/home/ach-p60.webp", width: 720, height: 335 },
  keyboard: { src: "/images/home/ach-k87.webp", width: 720, height: 369 },
  mouse: { src: "/images/home/ach-m90.webp", width: 446, height: 720 },
  "battery-charging": {
    src: "/images/home/ach-b10.webp",
    width: 720,
    height: 616,
  },
};

/**
 * Whole words of a slug, so "loa" matches "loa-di-dong" but not "phan-loai". Handheld POS comes before POS,
 * because "may-pos-cam-tay-va-pda" has both.
 */
const SLUG_WORDS: ReadonlyArray<
  readonly [Exclude<CategoryIconName, "package">, readonly string[]]
> = [
  ["printer", ["may-in", "printer", "printers"]],
  ["scan-barcode", ["may-quet", "barcode", "scanner", "scanners"]],
  ["tablet-smartphone", ["cam-tay", "handheld", "pda"]],
  ["monitor-smartphone", ["pos"]],
  ["archive", ["ngan-keo", "drawer", "drawers"]],
  [
    "headphones",
    ["tai-nghe", "headphones", "earphones", "earbuds", "headsets"],
  ],
  ["speaker", ["loa", "speakers"]],
  ["keyboard", ["ban-phim", "keyboards"]],
  ["mouse", ["chuot", "mice", "mouse"]],
  ["battery-charging", ["sac", "pin", "chargers", "power-banks"]],
];

/** Maps a category slug (Vietnamese or English) to its lucide icon key. */
export function getCategoryIconName(slug: string): CategoryIconName {
  const words = `-${slug.trim().toLowerCase()}-`;
  const match = SLUG_WORDS.find(([, candidates]) =>
    candidates.some((candidate) => words.includes(`-${candidate}-`)),
  );
  return match?.[0] ?? "package";
}

/** Returns the fixed cut-out art in public/images/home/ when one matches the category. */
export function getCategoryCutout(
  slugs: readonly string[],
): CategoryCutout | null {
  for (const slug of slugs) {
    const cutout = CUTOUTS[getCategoryIconName(slug)];
    if (cutout) {
      return cutout;
    }
  }
  return null;
}
