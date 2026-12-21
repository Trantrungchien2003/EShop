import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NoAccess } from "@/features/admin-layout/components/no-access";
import { canOpen, MENU_ITEMS } from "@/features/admin-layout/menu-items";
import { requireStaff } from "@/lib/auth/current-user";

type SectionPageProps = PageProps<"/admin/[section]">;

async function findMenuItem(params: SectionPageProps["params"]) {
  const { section } = await params;
  return MENU_ITEMS.find(({ href }) => href === `/admin/${section}`);
}

export async function generateMetadata({
  params,
}: SectionPageProps): Promise<Metadata> {
  return { title: (await findMenuItem(params))?.label };
}

/** Stands in for the menu items that have no page yet. A folder with the same name replaces it. */
export default async function SectionPage({ params }: SectionPageProps) {
  const { roles } = await requireStaff();
  const item = await findMenuItem(params);
  if (!item) notFound();
  if (!canOpen(item, roles)) return <NoAccess />;

  return (
    <>
      <h1 className="text-2xl font-bold">{item.label}</h1>
      <p className="mt-2 text-muted-foreground">
        Chức năng này đang được xây dựng.
      </p>
    </>
  );
}
