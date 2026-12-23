import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { DiscountCodeForm } from "@/features/discount-codes/components/discount-code-form";
import type { DiscountCodeDetail } from "@/features/discount-codes/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Sửa mã giảm giá" };

type EditDiscountCodePageProps = PageProps<"/admin/discount-codes/[id]">;

export default function EditDiscountCodePage({
  params,
}: EditDiscountCodePageProps) {
  return (
    <RoleGate>
      <EditDiscountCode params={params} />
    </RoleGate>
  );
}

async function EditDiscountCode({
  params,
}: Pick<EditDiscountCodePageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const discountCode = await getFromApi<DiscountCodeDetail>(
    `/api/admin/discount-codes/${encodeURIComponent(id)}`,
  );
  if (!discountCode) notFound();

  return (
    <DiscountCodeForm key={discountCode.version} discountCode={discountCode} />
  );
}
