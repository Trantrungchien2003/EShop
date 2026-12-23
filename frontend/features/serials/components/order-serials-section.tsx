"use client";

import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import {
  applySavedSerialsOverride,
  resolveItemSerials,
  resolveOrderVersion,
  type OrderSerialsOverride,
} from "../serial-assignment-state";
import type { AssignSerialsResponse, PendingSerialOrderItem } from "../types";
import { SerialAssignmentForm } from "./serial-assignment-form";

type OrderSerialsSectionProps = {
  orderId: number;
  version: string;
  items: PendingSerialOrderItem[];
};

export function OrderSerialsSection({
  orderId,
  version,
  items,
}: OrderSerialsSectionProps) {
  const [override, setOverride] = useState<OrderSerialsOverride | null>(null);

  if (items.length === 0) return null;

  const effectiveVersion = resolveOrderVersion(version, override);

  function handleItemSaved(data: AssignSerialsResponse) {
    setOverride((previous) =>
      applySavedSerialsOverride(previous, version, data),
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gán số serial</CardTitle>
      </CardHeader>
      <CardContent className="divide-y divide-border">
        {items.map((item) => {
          const assignedSerials = resolveItemSerials(
            version,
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
                orderId={orderId}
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
