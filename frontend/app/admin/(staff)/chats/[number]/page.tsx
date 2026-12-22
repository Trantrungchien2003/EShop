import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { parseChatNumber } from "@/features/admin-chats/chat-filters";
import { ChatDetailView } from "@/features/admin-chats/components/chat-detail-view";
import type { AdminChatDetail } from "@/features/admin-chats/types";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Chi tiết cuộc trò chuyện" };

type ChatDetailPageProps = PageProps<"/admin/chats/[number]">;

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
  const { number: rawNumber } = await params;
  const chatNumber = parseChatNumber(rawNumber);
  if (chatNumber === null) notFound();

  const chat = await getFromApi<AdminChatDetail>(
    `/api/admin/chats/${chatNumber}`,
  );
  if (!chat) notFound();

  return <ChatDetailView chat={chat} />;
}
