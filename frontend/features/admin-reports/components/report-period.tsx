import Form from "next/form";
import Link from "next/link";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import {
  REPORTS_PATH,
  toReportQueryString,
  type ReportPreset,
  type ReportPresetKey,
} from "../report-filters";

type ReportPeriodProps = {
  from: string;
  to: string;
  presets: ReportPreset[];
  activePresetKey: ReportPresetKey | null;
};

export function ReportPeriod({
  from,
  to,
  presets,
  activePresetKey,
}: ReportPeriodProps) {
  return (
    <section aria-label="Chọn khoảng thời gian báo cáo" className="space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end lg:justify-between">
        <nav
          aria-label="Khoảng thời gian nhanh"
          className="flex flex-wrap items-center gap-2"
        >
          {presets.map((preset) => {
            const isCurrent = preset.key === activePresetKey;
            const href = `${REPORTS_PATH}${toReportQueryString({
              from: preset.from,
              to: preset.to,
            })}`;

            return (
              <Link
                key={preset.key}
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={cn(
                  buttonVariants({
                    variant: isCurrent ? "default" : "outline",
                    size: "sm",
                  }),
                  "min-h-11 px-3 sm:min-h-8",
                )}
              >
                {preset.label}
              </Link>
            );
          })}
        </nav>

        <Form
          key={`${from}-${to}`}
          action={REPORTS_PATH}
          className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-end"
        >
          <div className="min-w-0 space-y-1">
            <Label
              htmlFor="report-from"
              className="text-xs text-muted-foreground"
            >
              Từ ngày
            </Label>
            <Input
              id="report-from"
              type="date"
              name="from"
              defaultValue={from}
              required
              className="min-h-11 w-full sm:min-h-8 sm:w-40"
            />
          </div>

          <div className="min-w-0 space-y-1">
            <Label
              htmlFor="report-to"
              className="text-xs text-muted-foreground"
            >
              Đến ngày
            </Label>
            <Input
              id="report-to"
              type="date"
              name="to"
              defaultValue={to}
              required
              className="min-h-11 w-full sm:min-h-8 sm:w-40"
            />
          </div>

          <Button type="submit" className="min-h-11 px-4 sm:min-h-8">
            Xem
          </Button>
        </Form>
      </div>

      <p className="text-xs text-muted-foreground">
        Số liệu tính theo ngày đặt đơn, giờ Việt Nam. Doanh thu VND và USD tính
        riêng, không quy đổi.
      </p>
    </section>
  );
}
