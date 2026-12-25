import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatVietnamTime } from "@/lib/vietnam-time";

import { CHATS_PATH } from "../chat-filters";
import {
  getChatCurrencyLabel,
  getChatLanguageLabel,
  getHandoffReasonLabel,
} from "../chat-labels";
import type { AdminChatDetail } from "../types";

type ChatDetailViewProps = {
  chat: AdminChatDetail;
};

export function ChatDetailView({ chat }: ChatDetailViewProps) {
  const reasonLabel = getHandoffReasonLabel(chat.handoffReason);

  return (
    <div className="max-w-4xl space-y-6">
      <div className="space-y-3">
        <Link
          href={CHATS_PATH}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 min-h-10 gap-1.5 sm:min-h-8",
          )}
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          Danh sách cuộc trò chuyện
        </Link>

        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-heading text-2xl font-semibold tabular-nums">
              Cuộc trò chuyện #{chat.number}
            </h1>
            {chat.handoffReason && (
              <Badge
                variant="outline"
                className="border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900 dark:bg-blue-950/60 dark:text-blue-200"
              >
                {reasonLabel}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Bắt đầu lúc {formatVietnamTime(chat.createdAt)} · Ngôn ngữ:{" "}
            {getChatLanguageLabel(chat.language)} · Tiền tệ:{" "}
            {getChatCurrencyLabel(chat.currency)}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Thông tin chuyển nhân viên</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Lý do chuyển</dt>
              <dd className="mt-0.5 font-medium text-foreground">
                {reasonLabel}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tóm tắt</dt>
              <dd className="mt-1 rounded-md border border-border bg-muted/30 p-3 break-words whitespace-pre-wrap text-foreground">
                {chat.handoffSummary?.trim() || "—"}
              </dd>
            </div>
          </dl>
          {chat.leadIds.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {chat.leadIds.map((id) => (
                <li key={id}>
                  <Link
                    href={`/admin/leads/${id}`}
                    className="font-medium text-primary-text underline-offset-4 hover:underline"
                  >
                    Yêu cầu báo giá #{id}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nội dung trao đổi ({chat.messages.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {chat.messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Chưa có tin nhắn nào.
            </p>
          ) : (
            <ol className="space-y-3">
              {chat.messages.map((message, index) => {
                const isCustomer = message.role === "user";

                return (
                  <li
                    key={`${message.createdAt}-${message.role}-${index}`}
                    className={cn(
                      "rounded-lg border p-3.5 text-sm",
                      isCustomer
                        ? "border-blue-200 bg-blue-50/70 dark:border-blue-900 dark:bg-blue-950/40"
                        : "border-border bg-muted/30",
                    )}
                  >
                    <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {isCustomer ? "Khách hàng" : "Trợ lý AI"}
                      </span>
                      <time
                        dateTime={message.createdAt}
                        className="text-xs text-muted-foreground tabular-nums"
                      >
                        {formatVietnamTime(message.createdAt)}
                      </time>
                    </div>
                    <p className="leading-relaxed break-words whitespace-pre-wrap text-foreground">
                      {message.content}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
