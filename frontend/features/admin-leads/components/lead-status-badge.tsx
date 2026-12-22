import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { LEAD_STATUS_LABELS, LINKED_ORDER_STATUS_LABELS } from "../lead-labels";
import type { LeadOrderStatus, LeadStatus } from "../types";

const LEAD_STATUS_STYLES: Record<LeadStatus, string> = {
  new: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200",
  contacted:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  converted:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
  closed: "border-border bg-muted text-muted-foreground",
};

const LINKED_ORDER_STYLES: Record<LeadOrderStatus, string> = {
  new: "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200",
  confirmed:
    "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200",
  shipping:
    "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/60 dark:text-amber-200",
  completed:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
  cancelled:
    "border-destructive/30 bg-destructive/10 text-destructive dark:border-destructive/40 dark:bg-destructive/20",
};

export function LeadStatusBadge({ status }: { status: LeadStatus }) {
  return (
    <Badge variant="outline" className={cn(LEAD_STATUS_STYLES[status])}>
      {LEAD_STATUS_LABELS[status]}
    </Badge>
  );
}

export function LinkedOrderStatusBadge({
  status,
}: {
  status: LeadOrderStatus;
}) {
  return (
    <Badge variant="outline" className={cn(LINKED_ORDER_STYLES[status])}>
      {LINKED_ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}
