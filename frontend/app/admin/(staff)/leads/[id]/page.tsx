import { AdminDeleteButton } from "@/components/admin-delete-button";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { LeadDetailView } from "@/features/admin-leads/components/lead-detail-view";
import type { LeadAssignee, LeadDetail } from "@/features/admin-leads/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Chi tiết yêu cầu báo giá" };

type LeadDetailPageProps = PageProps<"/admin/leads/[id]">;

export default function LeadDetailPage({ params }: LeadDetailPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <LeadDetailContent params={params} />
    </RoleGate>
  );
}

async function LeadDetailContent({
  params,
}: Pick<LeadDetailPageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const [lead, assignees] = await Promise.all([
    getFromApi<LeadDetail>(`/api/admin/leads/${encodeURIComponent(id)}`),
    getFromApi<LeadAssignee[]>("/api/admin/leads/assignees"),
  ]);
  if (!lead) notFound();

  return (
    <div className="space-y-6">
      <LeadDetailView lead={lead} assignees={assignees ?? []} />
      <AdminDeleteButton
        resource="leads"
        id={lead.id}
        confirmation={`Xóa yêu cầu của “${lead.name}”?`}
        label="Xóa yêu cầu"
      />
    </div>
  );
}
