import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { ReportView } from "@/features/admin-reports/components/report-view";
import {
  getReportPresets,
  getVietnamToday,
  readReportFilters,
  toReportQueryString,
} from "@/features/admin-reports/report-filters";
import type { SalesReport } from "@/features/admin-reports/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Báo cáo" };

type ReportsPageProps = PageProps<"/admin/reports">;

export default function ReportsPage({ searchParams }: ReportsPageProps) {
  return (
    <RoleGate>
      <SalesReportContent searchParams={searchParams} />
    </RoleGate>
  );
}

async function SalesReportContent({
  searchParams,
}: Pick<ReportsPageProps, "searchParams">) {
  const filters = readReportFilters(await searchParams);
  const report = await getFromApi<SalesReport>(
    `/api/admin/reports/sales${toReportQueryString(filters)}`,
  );

  if (!report) {
    throw new Error("The sales report is missing in the API.");
  }

  const presets = getReportPresets(getVietnamToday(new Date()));
  const activePreset = presets.find(
    (preset) => preset.from === report.from && preset.to === report.to,
  );

  return (
    <ReportView
      report={report}
      presets={presets}
      activePresetKey={activePreset?.key ?? null}
    />
  );
}
