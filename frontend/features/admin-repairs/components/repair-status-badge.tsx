import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { REPAIR_STATUS_LABELS } from "../repair-labels";
import type { RepairStatus } from "../types";

const REPAIR_STATUS_STYLES: Record<RepairStatus, string> = {
  received:
    "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200",
  checking:
    "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200",
  repairing:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  ready:
    "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-900 dark:bg-teal-950/60 dark:text-teal-200",
  returned:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
  rejected: "border-border bg-muted text-muted-foreground",
  cancelled: "border-border bg-muted text-muted-foreground",
};

export function RepairStatusBadge({ status }: { status: RepairStatus }) {
  return (
    <Badge variant="outline" className={cn(REPAIR_STATUS_STYLES[status])}>
      {REPAIR_STATUS_LABELS[status]}
    </Badge>
  );
}

export function RepairWarrantyBadge({
  isUnderWarranty,
}: {
  isUnderWarranty: boolean | null;
}) {
  if (isUnderWarranty === null) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <Badge
      variant="outline"
      className={
        isUnderWarranty
          ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
          : "border-border bg-muted text-muted-foreground"
      }
    >
      {isUnderWarranty ? "Còn bảo hành" : "Hết bảo hành"}
    </Badge>
  );
}
