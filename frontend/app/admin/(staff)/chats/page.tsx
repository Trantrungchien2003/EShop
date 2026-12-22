import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ChatList } from "@/features/admin-chats/components/chat-list";
import {
  CHATS_PATH,
  readChatFilters,
  toChatApiQueryString,
  toChatQueryString,
} from "@/features/admin-chats/chat-filters";
import type { AdminChatPage } from "@/features/admin-chats/types";
import { RoleGate } from "@/features/admin-layout/components/role-gate";
import { getFromApi } from "@/lib/api/server-api";

export const metadata: Metadata = { title: "Trợ lý AI" };

type ChatsPageProps = PageProps<"/admin/chats">;

export default function ChatsPage({ searchParams }: ChatsPageProps) {
  return (
    <RoleGate allowed={["Sales"]}>
      <Chats searchParams={searchParams} />
    </RoleGate>
  );
}

async function Chats({ searchParams }: Pick<ChatsPageProps, "searchParams">) {
  const filters = readChatFilters(await searchParams);
  const chats = await getFromApi<AdminChatPage>(
    `/api/admin/chats${toChatApiQueryString(filters)}`,
  );

  if (!chats) {
    throw new Error("The chat list is missing in the API.");
  }

  const lastPage = Math.max(1, Math.ceil(chats.totalCount / chats.pageSize));
  if (filters.page > lastPage) {
    redirect(CHATS_PATH + toChatQueryString({ ...filters, page: lastPage }));
  }

  return <ChatList chats={chats} filters={filters} />;
}
