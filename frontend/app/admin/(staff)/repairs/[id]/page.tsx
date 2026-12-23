import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { RepairDetailView } from "@/features/admin-repairs/components/repair-detail-view";
import type { AdminRepairDetail } from "@/features/admin-repairs/types";
import { getFromApi } from "@/lib/api/server-api";
import { getCurrentUser } from "@/lib/auth/current-user";
import { hasAnyRole } from "@/lib/auth/roles";

export const metadata: Metadata = { title: "Chi tiết phiếu sửa chữa" };

type RepairDetailPageProps = PageProps<"/admin/repairs/[id]">;

export default function AdminRepairDetailPage({
  params,
}: RepairDetailPageProps) {
  return (
    <RoleGate allowed={["Sales", "Warehouse"]}>
      <RepairDetailContent params={params} />
    </RoleGate>
  );
}

async function RepairDetailContent({
  params,
}: Pick<RepairDetailPageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const [repair, currentUser] = await Promise.all([
    getFromApi<AdminRepairDetail>(
      `/api/admin/repairs/${encodeURIComponent(id)}`,
    ),
    getCurrentUser(),
  ]);
  if (!repair) notFound();

  const canViewChat =
    currentUser !== null && hasAnyRole(currentUser.roles, ["Sales"]);

  return <RepairDetailView repair={repair} canViewChat={canViewChat} />;
}
