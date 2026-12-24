import type { Metadata } from "next";
import { Suspense } from "react";

import { FreshContent } from "@/components/fresh-content";
import type { FollowUp } from "@/features/admin-customers/customers";
import { FollowUps } from "@/features/admin-customers/components/follow-ups";
import { DashboardSkeleton } from "@/features/admin-dashboard/components/dashboard-skeleton";
import { DashboardView } from "@/features/admin-dashboard/components/dashboard-view";
import { loadDashboard } from "@/features/admin-dashboard/load-dashboard";
import { getVietnamToday } from "@/features/admin-reports/report-filters";
import { getFromApi } from "@/lib/api/server-api";
import { requireStaff } from "@/lib/auth/current-user";
import { hasAnyRole } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "Tổng quan" };

export default function AdminPage() {
  return (
    <FreshContent>
      <Suspense fallback={<DashboardSkeleton />}>
        <Overview />
      </Suspense>
    </FreshContent>
  );
}

async function Overview() {
  const { roles } = await requireStaff();
  const today = getVietnamToday(new Date());
  const sales = hasAnyRole(roles, ["Sales"]);
  const [data, due] = await Promise.all([
    loadDashboard(roles, today),
    sales ? getFromApi<FollowUp[]>("/api/admin/customers/follow-ups") : null,
  ]);

  return (
    <DashboardView
      data={data}
      followUps={
        sales ? (
          <FollowUps
            title="Chăm sóc khách hôm nay"
            items={(due ?? []).slice(0, 5)}
            overview
          />
        ) : undefined
      }
    />
  );
}
