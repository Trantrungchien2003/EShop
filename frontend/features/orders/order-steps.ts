import type { OrderHistoryEntry, OrderStatus } from "@/lib/orders/types";

export const ACTIVE_ORDER_STATUSES = [
  "new",
  "confirmed",
  "shipping",
  "completed",
] as const;

export type ActiveOrderStatus = (typeof ACTIVE_ORDER_STATUSES)[number];

export type OrderProgressStep = {
  status: ActiveOrderStatus;
  state: "completed" | "current" | "upcoming";
  at: string | null;
};

export type OrderStepSummary =
  | {
      kind: "active";
      steps: OrderProgressStep[];
    }
  | {
      kind: "cancelled";
      cancelledAt: string | null;
      history: OrderHistoryEntry[];
    };

/**
 * Builds the step-list representation for an order from its current status and history.
 * Cancelled orders are returned on their own instead of inside the normal 4-step progress list.
 */
export function buildOrderSteps(
  status: OrderStatus,
  history: readonly OrderHistoryEntry[],
): OrderStepSummary {
  const firstTimestampByStatus = new Map<OrderStatus, string>();
  for (const entry of history) {
    if (!firstTimestampByStatus.has(entry.status)) {
      firstTimestampByStatus.set(entry.status, entry.at);
    }
  }

  if (status === "cancelled") {
    return {
      kind: "cancelled",
      cancelledAt: firstTimestampByStatus.get("cancelled") ?? null,
      history: history.map((entry) => ({ status: entry.status, at: entry.at })),
    };
  }

  const currentIndex = ACTIVE_ORDER_STATUSES.indexOf(status);

  const steps: OrderProgressStep[] = ACTIVE_ORDER_STATUSES.map(
    (stepStatus, index) => {
      if (index < currentIndex) {
        return {
          status: stepStatus,
          state: "completed",
          at: firstTimestampByStatus.get(stepStatus) ?? null,
        };
      }
      if (index === currentIndex) {
        return {
          status: stepStatus,
          state: "current",
          at: firstTimestampByStatus.get(stepStatus) ?? null,
        };
      }
      return {
        status: stepStatus,
        state: "upcoming",
        at: null,
      };
    },
  );

  return { kind: "active", steps };
}
