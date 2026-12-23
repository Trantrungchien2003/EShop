import type { Metadata } from "next";

import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { SerialLookupView } from "@/features/serials/components/serial-lookup-view";
import { readSerialLookupQuery } from "@/features/serials/serial-filters";
import type { SerialLookupResult } from "@/features/serials/types";
import { getFromApi } from "@/lib/api/server-api";
import { requireStaff } from "@/lib/auth/current-user";
import { hasAnyRole } from "@/lib/auth/roles";
import { isValidSerialNumber } from "@/lib/serial-numbers";

export const metadata: Metadata = { title: "Tra cứu serial" };

type SerialLookupPageProps = PageProps<"/admin/serials">;

export default function AdminSerialLookupPage({
  searchParams,
}: SerialLookupPageProps) {
  return (
    <RoleGate allowed={["Sales", "Warehouse"]}>
      <SerialLookupContent searchParams={searchParams} />
    </RoleGate>
  );
}

async function SerialLookupContent({
  searchParams,
}: Pick<SerialLookupPageProps, "searchParams">) {
  const query = readSerialLookupQuery(await searchParams);
  const { roles } = await requireStaff();

  const result =
    query && isValidSerialNumber(query)
      ? await getFromApi<SerialLookupResult>(
          `/api/admin/serials/${encodeURIComponent(query)}`,
        )
      : null;

  return (
    <SerialLookupView
      query={query}
      result={result}
      canOpenOrders={hasAnyRole(roles, ["Sales"])}
    />
  );
}
