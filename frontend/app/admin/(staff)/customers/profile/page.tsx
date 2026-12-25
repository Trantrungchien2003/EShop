import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { getHandoffReasonLabel } from "@/features/admin-chats/chat-labels";
import {
  profileHref,
  type Contact,
  type Note,
} from "@/features/admin-customers/customers";
import { Notes } from "@/features/admin-customers/components/notes";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { LeadStatusBadge } from "@/features/admin-leads/components/lead-status-badge";
import { getLeadSourceLabel } from "@/features/admin-leads/lead-labels";
import type { LeadStatus } from "@/features/admin-leads/types";
import { OrderStatusBadge } from "@/features/admin-orders/components/order-status-badge";
import type { OrderStatus } from "@/features/admin-orders/types";
import { fetchWithSession } from "@/lib/api/server-api";
import {
  formatPrice,
  fromApiCurrency,
  type ApiCurrency,
} from "@/lib/format-price";
import { formatVietnamTime } from "@/lib/vietnam-time";

export const metadata = { title: "Hồ sơ khách hàng" };
type Props = Pick<PageProps<"/admin/customers/profile">, "searchParams">;
type Profile = Contact & {
  names: string[];
  account: {
    fullName: string | null;
    email: string;
    phone: string | null;
    createdAt: string | null;
    resellerLevel: number | null;
  } | null;
  orders: {
    id: number;
    code: string;
    createdAt: string;
    status: OrderStatus;
    total: number;
    currency: ApiCurrency;
  }[];
  leads: {
    id: number;
    createdAt: string;
    status: LeadStatus;
    source: string;
    productName: string | null;
  }[];
  chats: { number: number; createdAt: string; handoffReason: string | null }[];
  relatedPhones: string[];
  relatedEmails: string[];
  notes: Note[];
};

export default function ProfilePage({ searchParams }: Props) {
  return (
    <RoleGate allowed={["Sales"]}>
      <CustomerProfile searchParams={searchParams} />
    </RoleGate>
  );
}
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">{children}</CardContent>
    </Card>
  );
}
async function CustomerProfile({ searchParams }: Props) {
  const { phone, email } = await searchParams;
  if (
    (phone !== undefined) === (email !== undefined) ||
    typeof (phone ?? email) !== "string"
  )
    notFound();
  const key = phone !== undefined ? "phone" : "email";
  const response = await fetchWithSession(
    "/api/admin/customers/profile?" +
      key +
      "=" +
      encodeURIComponent(String(phone ?? email).trim()),
  );
  if (response?.status === 400 || response?.status === 404) notFound();
  if (!response?.ok) throw new Error("Không tải được hồ sơ khách hàng.");
  const data: Profile = await response.json();
  const { account, orders, leads, chats } = data;
  const related = [
    ...data.relatedPhones.map((phone) => ({ phone, email: null })),
    ...data.relatedEmails.map((email) => ({ phone: null, email })),
  ];
  return (
    <div className="max-w-5xl space-y-6">
      <header className="space-y-2">
        <Link
          className="text-sm text-primary-text hover:underline"
          href="/admin/customers"
        >
          Khách hàng
        </Link>
        <h1 className="font-heading text-2xl font-semibold break-all">
          {data.phone ?? data.email}
        </h1>
        <p className="text-muted-foreground">{data.names.join(", ")}</p>
      </header>
      {account && (
        <Section title="Tài khoản">
          <p className="break-words">
            {[account.fullName, account.email, account.phone]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <p className="text-muted-foreground">
            {account.createdAt &&
              "Đăng ký lúc " + formatVietnamTime(account.createdAt)}
            {account.resellerLevel && " · Đại lý cấp " + account.resellerLevel}
          </p>
        </Section>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Đơn hàng">
          {!orders.length && "Chưa có đơn hàng."}
          {orders.map((o) => (
            <Link
              key={o.id}
              href={"/admin/orders/" + o.id}
              className="flex flex-wrap items-center gap-2 hover:underline"
            >
              <span className="font-medium text-primary-text">{o.code}</span>
              <OrderStatusBadge status={o.status} />
              <span className="ml-auto">
                {formatPrice(o.total, fromApiCurrency(o.currency))}
              </span>
              <span className="basis-full text-muted-foreground">
                {formatVietnamTime(o.createdAt)}
              </span>
            </Link>
          ))}
        </Section>
        <Section title="Yêu cầu báo giá">
          {!leads.length && "Chưa có yêu cầu."}
          {leads.map((l) => (
            <Link
              key={l.id}
              href={"/admin/leads/" + l.id}
              className="flex flex-wrap items-center gap-2 hover:underline"
            >
              <span className="font-medium text-primary-text">
                #{l.id} · {l.productName ?? getLeadSourceLabel(l.source)}
              </span>
              <LeadStatusBadge status={l.status} />
              <span className="basis-full text-muted-foreground">
                {formatVietnamTime(l.createdAt)}
              </span>
            </Link>
          ))}
        </Section>
        <Section title="Trò chuyện AI">
          {!chats.length && "Chưa có cuộc trò chuyện."}
          {chats.map((c) => (
            <Link
              key={c.number}
              className="block text-primary-text hover:underline"
              href={"/admin/chats/" + c.number}
            >
              #{c.number} · {getHandoffReasonLabel(c.handoffReason)} ·{" "}
              {formatVietnamTime(c.createdAt)}
            </Link>
          ))}
        </Section>
        <Section title="Liên hệ khác">
          {!related.length && "Chưa có liên hệ khác."}
          {related.map((c) => (
            <Link
              key={profileHref(c)}
              className="block break-all text-primary-text hover:underline"
              href={profileHref(c)}
            >
              {c.phone ?? c.email}
            </Link>
          ))}
        </Section>
      </div>
      <Section title="Ghi chú & lịch chăm sóc">
        <Notes
          contact={{ phone: data.phone, email: data.email }}
          notes={data.notes}
          now={new Date().toISOString()}
        />
      </Section>
    </div>
  );
}
