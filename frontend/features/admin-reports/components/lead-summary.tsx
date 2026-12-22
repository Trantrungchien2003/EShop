import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import type { LeadReportSummary, LeadSourceSummary } from "../types";

type LeadSummaryProps = {
  leads: LeadReportSummary;
};

const PERCENT_FORMATTER = new Intl.NumberFormat("vi-VN", {
  style: "percent",
  maximumFractionDigits: 1,
});

const SOURCE_LABELS: Record<string, string> = {
  quoteForm: "Form báo giá",
  consultationForm: "Form tư vấn",
  chat: "Trợ lý AI",
};

const DEFAULT_SOURCES: readonly string[] = ["quoteForm", "consultationForm"];

function formatConversionRate(converted: number, total: number): string {
  if (total <= 0) return "—";
  return PERCENT_FORMATTER.format(converted / total);
}

function getSourceRows(bySource: LeadSourceSummary[]): LeadSourceSummary[] {
  const byKey = new Map(bySource.map((item) => [item.source, item]));
  const rows: LeadSourceSummary[] = DEFAULT_SOURCES.map(
    (source) => byKey.get(source) ?? { source, total: 0, converted: 0 },
  );

  for (const item of bySource) {
    if (!DEFAULT_SOURCES.includes(item.source)) {
      rows.push(item);
    }
  }

  return rows;
}

export function LeadSummary({ leads }: LeadSummaryProps) {
  const sourceRows = getSourceRows(leads.bySource);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Yêu cầu báo giá và tư vấn</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Tổng yêu cầu</p>
            <p className="mt-0.5 font-heading text-2xl font-semibold proportional-nums">
              {leads.total}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Thành đơn hàng</p>
            <p className="mt-0.5 font-heading text-2xl font-semibold proportional-nums">
              {leads.converted}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Tỷ lệ chuyển đổi</p>
            <p className="mt-0.5 font-heading text-2xl font-semibold proportional-nums">
              {formatConversionRate(leads.converted, leads.total)}
            </p>
          </div>
        </div>

        <ul className="divide-y divide-border border-t border-border">
          {sourceRows.map((row) => (
            <li
              key={row.source}
              className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-sm"
            >
              <span className="font-medium text-foreground">
                {SOURCE_LABELS[row.source] ?? row.source}
              </span>
              <span className="text-muted-foreground tabular-nums">
                {row.total} yêu cầu · {row.converted} thành đơn hàng ·{" "}
                <span className="font-medium text-foreground">
                  {formatConversionRate(row.converted, row.total)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
