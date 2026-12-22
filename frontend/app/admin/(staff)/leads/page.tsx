import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { LeadList } from "@/features/admin-leads/components/lead-list";
import {
  LEADS_PATH,
  readLeadFilters,
  toLeadApiQueryString,
  toLeadQueryString,
} from "@/features/admin-leads/lead-filters";
import type {
  LeadAssignee,
  LeadCounts,
  LeadPage,
} from "@/features/admin-leads/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Yêu cầu báo giá" };

type LeadsPageProps = PageProps<"/admin/leads">;

export default function LeadsPage({ searchParams }: LeadsPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <Leads searchParams={searchParams} />
    </RoleGate>
  );
}

async function Leads({ searchParams }: Pick<LeadsPageProps, "searchParams">) {
  const filters = readLeadFilters(await searchParams);
  const [leads, counts, assignees] = await Promise.all([
    getFromApi<LeadPage>(`/api/admin/leads${toLeadApiQueryString(filters)}`),
    getFromApi<LeadCounts>("/api/admin/leads/counts"),
    getFromApi<LeadAssignee[]>("/api/admin/leads/assignees"),
  ]);

  if (!leads || !counts) {
    throw new Error("The lead list is missing in the API.");
  }

  const lastPage = Math.max(1, Math.ceil(leads.totalCount / leads.pageSize));
  if (filters.page > lastPage) {
    redirect(LEADS_PATH + toLeadQueryString({ ...filters, page: lastPage }));
  }

  return (
    <LeadList
      leads={leads}
      counts={counts}
      assignees={assignees ?? []}
      filters={filters}
    />
  );
}
