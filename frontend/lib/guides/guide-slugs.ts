import {
  getCategoryIconName,
  type CategoryIconName,
} from "@/lib/catalog/category-visuals";

export const GUIDE_SLUGS = [
  "printer-setup",
  "barcode-scanner-setup",
  "pos-terminal-setup",
  "handheld-pos-setup",
  "cash-drawer-setup",
  "headphones-setup",
  "speaker-setup",
  "keyboard-setup",
  "mouse-setup",
  "safe-charging",
  "ultraviewer",
] as const;

export type GuideSlug = (typeof GUIDE_SLUGS)[number];

const CATEGORY_GUIDES: Record<CategoryIconName, GuideSlug | null> = {
  printer: "printer-setup",
  "scan-barcode": "barcode-scanner-setup",
  "monitor-smartphone": "pos-terminal-setup",
  "tablet-smartphone": "handheld-pos-setup",
  archive: "cash-drawer-setup",
  headphones: "headphones-setup",
  speaker: "speaker-setup",
  keyboard: "keyboard-setup",
  mouse: "mouse-setup",
  "battery-charging": "safe-charging",
  package: null,
};

export function getGuideSlugForCategory(
  slugs: readonly string[],
): GuideSlug | null {
  for (const slug of slugs) {
    const guide = CATEGORY_GUIDES[getCategoryIconName(slug)];
    if (guide) return guide;
  }
  return null;
}
