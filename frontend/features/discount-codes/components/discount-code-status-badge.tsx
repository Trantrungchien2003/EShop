import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import type { DiscountCodeStatus } from "../types";

export const DISCOUNT_CODE_STATUS_LABELS: Record<DiscountCodeStatus, string> = {
  running: "Đang chạy",
  upcoming: "Sắp chạy",
  ended: "Đã kết thúc",
  inactive: "Đang tắt",
  usedUp: "Hết lượt",
};

const STATUS_STYLES: Record<DiscountCodeStatus, string> = {
  running:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
  upcoming:
    "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200",
  ended: "border-border bg-muted text-muted-foreground",
  inactive:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  usedUp:
    "border-destructive/30 bg-destructive/10 text-destructive dark:border-destructive/40 dark:bg-destructive/20",
};

export function DiscountCodeStatusBadge({
  status,
}: {
  status: DiscountCodeStatus;
}) {
  return (
    <Badge variant="outline" className={cn(STATUS_STYLES[status])}>
      {DISCOUNT_CODE_STATUS_LABELS[status]}
    </Badge>
  );
}
