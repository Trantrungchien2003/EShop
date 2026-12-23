import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { AccountDetailView } from "@/features/customer-accounts/components/account-detail-view";
import type { AccountDetail } from "@/features/customer-accounts/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Chi tiết tài khoản khách" };
type Props = PageProps<"/admin/customer-accounts/[id]">;
export default function AccountPage({ params }: Props) {
  return (
    <RoleGate>
      <Detail params={params} />
    </RoleGate>
  );
}
async function Detail({ params }: Pick<Props, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) notFound();
  const account = await getFromApi<AccountDetail>(
    `/api/admin/customer-accounts/${id}`,
  );
  if (!account) notFound();
  return <AccountDetailView key={account.concurrencyStamp} account={account} />;
}
