import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonVariants } from "@/components/ui/button";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { LeadOrderForm } from "@/features/admin-leads/components/lead-order-form";
import { getCountryOptionsVi } from "@/features/admin-leads/countries";
import { LEADS_PATH } from "@/features/admin-leads/lead-filters";
import type { LeadDetail, OrderProduct } from "@/features/admin-leads/types";
import { getFromApi } from "@/lib/api/server-api";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tạo đơn hàng từ yêu cầu báo giá" };

type LeadOrderPageProps = PageProps<"/admin/leads/[id]/order">;

export default function LeadOrderPage({ params }: LeadOrderPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <LeadOrderContent params={params} />
    </RoleGate>
  );
}

async function LeadOrderContent({
  params,
}: Pick<LeadOrderPageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const lead = await getFromApi<LeadDetail>(
    `/api/admin/leads/${encodeURIComponent(id)}`,
  );
  if (!lead) notFound();

  if (lead.order && lead.order.status !== "cancelled") {
    return (
      <div className="max-w-xl space-y-4">
        <h1 className="font-heading text-2xl font-semibold">
          Tạo đơn hàng từ yêu cầu báo giá
        </h1>
        <p className="text-sm text-muted-foreground">
          Yêu cầu này đã được tạo đơn hàng{" "}
          <span className="font-mono font-medium text-foreground">
            {lead.order.code}
          </span>{" "}
          nên không thể tạo thêm đơn mới.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/orders/${lead.order.id}`}
            className={cn(buttonVariants(), "min-h-10 sm:min-h-8")}
          >
            Xem đơn hàng {lead.order.code}
          </Link>
          <Link
            href={`${LEADS_PATH}/${lead.id}`}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "min-h-10 sm:min-h-8",
            )}
          >
            Quay lại yêu cầu báo giá
          </Link>
        </div>
      </div>
    );
  }

  let initialProduct: OrderProduct | null = null;
  let missingInitialProduct = false;

  if (lead.product) {
    const query = new URLSearchParams({
      search: lead.product.sku,
      language: "vi",
    });
    const candidates = await getFromApi<OrderProduct[]>(
      `/api/admin/order-products?${query}`,
    );
    initialProduct =
      candidates?.find((item) => item.id === lead.product?.id) ?? null;
    if (!initialProduct) {
      missingInitialProduct = true;
    }
  }

  return (
    <LeadOrderForm
      lead={lead}
      initialProduct={initialProduct}
      missingInitialProduct={missingInitialProduct}
      countries={getCountryOptionsVi()}
    />
  );
}
