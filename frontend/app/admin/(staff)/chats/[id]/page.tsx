import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChatDetailView } from "@/features/admin-chats/components/chat-detail-view";
import { isValidChatId } from "@/features/admin-chats/chat-filters";
import type { AdminChatDetail } from "@/features/admin-chats/types";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Chi tiết cuộc trò chuyện" };

type ChatDetailPageProps = PageProps<"/admin/chats/[id]">;

export default function ChatDetailPage({ params }: ChatDetailPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <ChatDetailContent params={params} />
    </RoleGate>
  );
}

async function ChatDetailContent({
  params,
}: Pick<ChatDetailPageProps, "params">) {
  const { id } = await params;
  if (!isValidChatId(id)) notFound();

  const chat = await getFromApi<AdminChatDetail>(
    `/api/admin/chats/${encodeURIComponent(id)}`,
  );
  if (!chat) notFound();

  return <ChatDetailView chat={chat} />;
}
