import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { BannerForm } from "@/features/banners/components/banner-form";
import type { BannerDetail } from "@/features/banners/types";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Sửa banner" };

type EditBannerPageProps = PageProps<"/admin/banners/[id]">;

export default function EditBannerPage({ params }: EditBannerPageProps) {
  return (
    <RoleGate>
      <EditBanner params={params} />
    </RoleGate>
  );
}

async function EditBanner({ params }: Pick<EditBannerPageProps, "params">) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) notFound();

  const banner = await getFromApi<BannerDetail>(
    `/api/admin/banners/${encodeURIComponent(id)}`,
  );
  if (!banner) notFound();

  return <BannerForm key={banner.version} banner={banner} />;
}
