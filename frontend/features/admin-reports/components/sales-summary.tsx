import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  formatPrice,
  fromApiCurrency,
  type ApiCurrency,
} from "@/lib/format-price";

import type { CurrencySalesSummary } from "../types";

type SalesSummaryProps = {
  sales: CurrencySalesSummary[];
};

const DISPLAY_CURRENCIES: readonly ApiCurrency[] = ["vnd", "usd"];

function emptyCurrencySummary(currency: ApiCurrency): CurrencySalesSummary {
  return {
    currency,
    completedOrders: 0,
    completedTotal: 0,
    completedShipping: 0,
    openOrders: 0,
    openTotal: 0,
    collected: 0,
  };
}

export function SalesSummary({ sales }: SalesSummaryProps) {
  const entries = DISPLAY_CURRENCIES.map(
    (currency) =>
      sales.find((entry) => entry.currency === currency) ??
      emptyCurrencySummary(currency),
  );

  return (
    <section
      aria-label="Tổng hợp doanh thu theo tiền tệ"
      className="grid gap-4 sm:grid-cols-2"
    >
      {entries.map((entry) => {
        const currency = fromApiCurrency(entry.currency);
        const title = currency === "VND" ? "Doanh thu VND" : "Doanh thu USD";

        return (
          <Card key={entry.currency} className="min-w-0">
            <CardHeader>
              <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <p className="font-heading text-3xl font-semibold tracking-tight proportional-nums">
                  {formatPrice(entry.completedTotal, currency)}
                </p>
                <p className="text-sm text-muted-foreground">
                  {entry.completedOrders} đơn đã hoàn tất, gồm{" "}
                  {formatPrice(entry.completedShipping, currency)} phí vận
                  chuyển
                </p>
              </div>

              <div className="space-y-1 border-t border-border pt-3 text-sm text-muted-foreground">
                <p className="tabular-nums">
                  Đơn đang xử lý:{" "}
                  <span className="font-medium text-foreground">
                    {entry.openOrders} đơn ·{" "}
                    {formatPrice(entry.openTotal, currency)}
                  </span>
                </p>
                <p className="tabular-nums">
                  Đã thu tiền:{" "}
                  <span className="font-medium text-foreground">
                    {formatPrice(entry.collected, currency)}
                  </span>
                </p>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </section>
  );
}
