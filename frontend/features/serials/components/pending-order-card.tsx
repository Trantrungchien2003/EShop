"use client";

import { ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import {
  applySavedSerialsOverride,
  resolveItemSerials,
  resolveOrderVersion,
  type OrderSerialsOverride,
} from "../serial-assignment-state";
import type { AssignSerialsResponse, PendingSerialOrder } from "../types";
import { SerialAssignmentForm } from "./serial-assignment-form";

type PendingOrderCardProps = {
  order: PendingSerialOrder;
  canOpenOrders: boolean;
};

export function PendingOrderCard({
  order,
  canOpenOrders,
}: PendingOrderCardProps) {
  const [override, setOverride] = useState<OrderSerialsOverride | null>(null);

  const effectiveVersion = resolveOrderVersion(order.version, override);

  function handleItemSaved(data: AssignSerialsResponse) {
    setOverride((previous) =>
      applySavedSerialsOverride(previous, order.version, data),
    );
  }

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 space-y-0 border-b border-border pb-4">
        <div className="min-w-0 space-y-1">
          <CardTitle className="font-mono text-lg">{order.code}</CardTitle>
          <p className="text-sm text-muted-foreground tabular-nums">
            Ngày tạo: {formatVietnamTime(order.createdAt)}
          </p>
        </div>

        {canOpenOrders && (
          <Link
            href={`/admin/orders/${order.orderId}`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "min-h-11 gap-1.5 sm:min-h-8",
            )}
          >
            <span>Chi tiết đơn</span>
            <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </CardHeader>

      <CardContent className="divide-y divide-border pt-4">
        {order.items.map((item) => {
          const assignedSerials = resolveItemSerials(
            order.version,
            item.itemId,
            item.serialNumbers,
            override,
          );
          const isComplete = assignedSerials.length >= item.quantity;
          return (
            <div
              key={item.itemId}
              className="space-y-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium break-words">{item.name}</p>
                  <p className="font-mono text-xs text-muted-foreground">
                    {item.sku}
                  </p>
                </div>
                <Badge variant={isComplete ? "secondary" : "outline"}>
                  Đã gán {assignedSerials.length}/{item.quantity}
                </Badge>
              </div>

              <SerialAssignmentForm
                orderId={order.orderId}
                itemId={item.itemId}
                version={effectiveVersion}
                quantity={item.quantity}
                assignedSerials={assignedSerials}
                onSaved={handleItemSaved}
              />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
