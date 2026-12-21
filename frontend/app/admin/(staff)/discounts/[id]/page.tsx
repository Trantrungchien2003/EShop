import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { DiscountForm } from "@/features/discounts/components/discount-form";
import {
  DISCOUNTS_PATH,
  toQueryString,
} from "@/features/discounts/discount-filters";
import type { Discount } from "@/features/discounts/types";
import { getFromApi } from "@/lib/api/server-api";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Sửa khuyến mãi" };

type EditDiscountPageProps = PageProps<"/admin/discounts/[id]">;

export default function EditDiscountPage({ params }: EditDiscountPageProps) {
  return (
    <RoleGate>
      <EditDiscount params={params} />
    </RoleGate>
  );
}

async function EditDiscount({ params }: Pick<EditDiscountPageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const discount = await getFromApi<Discount>(
    `/api/admin/discounts/${encodeURIComponent(id)}`,
  );
  if (!discount) notFound();

  if (discount.status === "ended") {
    return (
      <div className="max-w-xl space-y-4">
        <h1 className="font-heading text-2xl font-semibold">Sửa khuyến mãi</h1>
        <p className="text-sm text-muted-foreground">
          Đợt giảm giá này đã kết thúc nên không sửa được.
        </p>
        <Link
          href={`${DISCOUNTS_PATH}${toQueryString({
            status: "ended",
            search: "",
            page: 1,
          })}`}
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Quay lại danh sách khuyến mãi
        </Link>
      </div>
    );
  }

  return <DiscountForm discount={discount} />;
}
