import {
  formatVietnameseDate,
  type ReportPreset,
  type ReportPresetKey,
} from "../report-filters";
import type { SalesReport } from "../types";
import { BestSellerTable } from "./best-seller-table";
import { DailyOrdersChart } from "./daily-orders-chart";
import { LeadSummary } from "./lead-summary";
import { OrderStatusSummary } from "./order-status-summary";
import { ReportPeriod } from "./report-period";
import { SalesSummary } from "./sales-summary";

type ReportViewProps = {
  report: SalesReport;
  presets: ReportPreset[];
  activePresetKey: ReportPresetKey | null;
};

export function ReportView({
  report,
  presets,
  activePresetKey,
}: ReportViewProps) {
  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Báo cáo</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Từ {formatVietnameseDate(report.from)} đến{" "}
          {formatVietnameseDate(report.to)}
        </p>
      </div>

      <ReportPeriod
        from={report.from}
        to={report.to}
        presets={presets}
        activePresetKey={activePresetKey}
      />

      <SalesSummary sales={report.sales} />

      <div className="grid gap-4 lg:grid-cols-2">
        <OrderStatusSummary orders={report.orders} />
        <LeadSummary leads={report.leads} />
      </div>

      <DailyOrdersChart days={report.days} />

      <BestSellerTable items={report.bestSellers} />
    </div>
  );
}
