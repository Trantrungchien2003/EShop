import Link from "next/link";

import { Pagination } from "@/components/pagination";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import {
  CHATS_PATH,
  toChatQueryString,
  type ChatFilters,
} from "../chat-filters";
import { getChatLanguageLabel, getHandoffReasonLabel } from "../chat-labels";
import type { AdminChatPage } from "../types";

type ChatListProps = {
  chats: AdminChatPage;
  filters: ChatFilters;
};

function LinkedLead({ leadId }: { leadId: number | null }) {
  if (leadId === null) return null;
  return (
    <Link
      href={`/admin/leads/${leadId}`}
      className="mt-1 flex min-h-11 w-fit items-center text-xs font-medium whitespace-normal text-primary-text underline-offset-4 hover:underline md:min-h-0"
    >
      Đã gửi yêu cầu #{leadId}
    </Link>
  );
}

export function ChatList({ chats, filters }: ChatListProps) {
  const pageCount =
    chats.pageSize > 0 ? Math.ceil(chats.totalCount / chats.pageSize) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-2xl font-semibold">Trợ lý AI</h1>
        <p className="text-sm text-muted-foreground">
          Cuộc trò chuyện được xóa sau 90 ngày.
        </p>
      </div>

      <nav
        aria-label="Lọc cuộc trò chuyện"
        className="flex flex-wrap items-center gap-1.5 border-b border-border pb-3"
      >
        <Link
          href={CHATS_PATH}
          aria-current={!filters.handedOff ? "page" : undefined}
          className={cn(
            buttonVariants({
              variant: !filters.handedOff ? "default" : "ghost",
              size: "sm",
            }),
            "min-h-10 px-3 sm:min-h-8",
          )}
        >
          Tất cả
        </Link>
        <Link
          href={`${CHATS_PATH}${toChatQueryString({ handedOff: true, page: 1 })}`}
          aria-current={filters.handedOff ? "page" : undefined}
          className={cn(
            buttonVariants({
              variant: filters.handedOff ? "default" : "ghost",
              size: "sm",
            }),
            "min-h-10 px-3 sm:min-h-8",
          )}
        >
          Chỉ cuộc cần nhân viên
        </Link>
      </nav>

      <p className="text-sm text-muted-foreground">
        {chats.totalCount} cuộc trò chuyện
      </p>

      {chats.items.length === 0 ? (
        <p className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">
          {filters.handedOff
            ? "Chưa có cuộc trò chuyện nào cần nhân viên."
            : "Chưa có cuộc trò chuyện nào."}
        </p>
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {chats.items.map((chat) => {
              const reasonLabel = getHandoffReasonLabel(chat.handoffReason);
              const detailHref = `${CHATS_PATH}/${chat.number}`;

              return (
                <Card key={chat.number} size="sm">
                  <CardContent className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <p className="flex flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
                          <span className="text-muted-foreground">
                            #{chat.number}
                          </span>
                          <span className="font-medium">
                            {formatVietnamTime(chat.updatedAt)}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {getChatLanguageLabel(chat.language)} ·{" "}
                          {chat.userMessageCount} tin nhắn
                        </p>
                      </div>
                      {chat.handoffReason ? (
                        <Badge
                          variant="outline"
                          className="border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200"
                        >
                          {reasonLabel}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </div>

                    <p className="truncate text-sm text-foreground">
                      {chat.firstMessage?.trim() || "—"}
                    </p>

                    <LinkedLead leadId={chat.leadId} />
                    <div className="flex justify-end border-t border-border pt-2">
                      <Link
                        href={detailHref}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "min-h-10 px-3",
                        )}
                      >
                        Chi tiết
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Số</TableHead>
                  <TableHead>Thời gian cập nhật</TableHead>
                  <TableHead>Ngôn ngữ</TableHead>
                  <TableHead className="text-right">Số tin nhắn</TableHead>
                  <TableHead>Lý do chuyển</TableHead>
                  <TableHead>Tin nhắn đầu tiên</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Thao tác</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {chats.items.map((chat) => {
                  const reasonLabel = getHandoffReasonLabel(chat.handoffReason);
                  const detailHref = `${CHATS_PATH}/${chat.number}`;

                  return (
                    <TableRow key={chat.number}>
                      <TableCell className="text-muted-foreground tabular-nums">
                        #{chat.number}
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {formatVietnamTime(chat.updatedAt)}
                      </TableCell>
                      <TableCell>
                        {getChatLanguageLabel(chat.language)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {chat.userMessageCount}
                      </TableCell>
                      <TableCell>
                        {chat.handoffReason ? (
                          <Badge
                            variant="outline"
                            className="border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200"
                          >
                            {reasonLabel}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                        <LinkedLead leadId={chat.leadId} />
                      </TableCell>
                      <TableCell className="max-w-xs lg:max-w-md">
                        <p className="truncate">
                          {chat.firstMessage?.trim() || "—"}
                        </p>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link
                          href={detailHref}
                          aria-label={`Chi tiết cuộc trò chuyện #${chat.number}`}
                          className={cn(
                            buttonVariants({ variant: "outline", size: "sm" }),
                          )}
                        >
                          Chi tiết
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      <Pagination
        page={chats.page}
        pageCount={pageCount}
        getHref={(page) =>
          `${CHATS_PATH}${toChatQueryString({ ...filters, page })}`
        }
      />
    </div>
  );
}
