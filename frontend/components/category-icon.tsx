import {
  ArchiveIcon,
  MonitorSmartphoneIcon,
  PackageIcon,
  PrinterIcon,
  ScanBarcodeIcon,
  TabletSmartphoneIcon,
} from "lucide-react";

import {
  getCategoryIconName,
  type CategoryIconName,
} from "@/lib/catalog/category-visuals";

const ICON_COMPONENTS: Record<CategoryIconName, typeof PackageIcon> = {
  printer: PrinterIcon,
  "scan-barcode": ScanBarcodeIcon,
  "monitor-smartphone": MonitorSmartphoneIcon,
  "tablet-smartphone": TabletSmartphoneIcon,
  archive: ArchiveIcon,
  package: PackageIcon,
};

type CategoryIconProps = {
  slug: string;
  className?: string;
};

/** Renders the lucide icon matched to a category slug, falling back to PackageIcon. */
export function CategoryIcon({
  slug,
  className = "size-4 shrink-0",
}: CategoryIconProps) {
  const Icon = ICON_COMPONENTS[getCategoryIconName(slug)];
  return <Icon className={className} aria-hidden="true" />;
}
