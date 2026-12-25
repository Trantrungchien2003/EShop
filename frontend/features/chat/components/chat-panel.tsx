"use client";

import {
  useEffect,
  useId,
  useRef,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { cn } from "cn";
import {
  AlertTriangleIcon,
  BotIcon,
  HeadsetIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
  RotateCcwIcon,
  SendHorizontalIcon,
  WrenchIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";

import { formatTemplate } from "@/lib/format-template";
import type { Currency } from "@/lib/format-price";
import type { Locale } from "@/lib/i18n/locales";
import type {
  FloatingContactKind,
  FloatingContactLink,
} from "@/lib/store/contact-links";

import { MAX_CHAT_MESSAGE_LENGTH } from "../chat-api";
import { parseChatMessageParts } from "../linkify";
import type {
  ChatHandoffReason,
  ChatMessage,
  ChatWidgetLabels,
} from "../types";
import { ChatProductStrip } from "./chat-product-strip";

export type ChatPanelError =
  null | "unavailable" | "messageLimit" | "rateLimited" | "invalid";

type ChatPanelProps = {
  locale: Locale;
  currency: Currency;
  storeName: string | null;
  contactLinks: readonly FloatingContactLink[];
  messages: readonly ChatMessage[];
  inputText: string;
  isSending: boolean;
  conversationRestarted: boolean;
  remainingMessages: number | null;
  messageLimitReached: boolean;
  errorKind: ChatPanelError;
  labels: ChatWidgetLabels;
  onInputChange: (value: string) => void;
  onSend: (text?: string) => void;
  onNewConversation: () => void;
  onHandoff: (summary?: string, reason?: ChatHandoffReason) => void;
  onNavigateLink: () => void;
  onClose: () => void;
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "textarea:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const COUNTER_SHOW_THRESHOLD = 800;

function renderContactIcon(kind: FloatingContactKind) {
  switch (kind) {
    case "zalo":
    case "whatsApp":
      return (
        <MessageCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
      );
    case "call":
      return <PhoneIcon className="size-3.5 shrink-0" aria-hidden="true" />;
    case "email":
      return <MailIcon className="size-3.5 shrink-0" aria-hidden="true" />;
  }
}

function getContactLabel(
  kind: FloatingContactKind,
  labels: ChatWidgetLabels,
): string {
  switch (kind) {
    case "zalo":
      return labels.contactZalo;
    case "call":
      return labels.contactCall;
    case "whatsApp":
      return labels.contactWhatsApp;
    case "email":
      return labels.contactEmail;
  }
}

export function ChatPanel({
  locale,
  currency,
  storeName,
  contactLinks,
  messages,
  inputText,
  isSending,
  conversationRestarted,
  remainingMessages,
  messageLimitReached,
  errorKind,
  labels,
  onInputChange,
  onSend,
  onNewConversation,
  onHandoff,
  onNavigateLink,
  onClose,
}: ChatPanelProps) {
  const titleId = useId();
  const disclosureId = useId();
  const inputId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    closeButtonRef.current?.focus();

    const isPhoneSheet = window.innerWidth < 640;
    const previousOverflow = document.body.style.overflow;
    if (isPhoneSheet) {
      document.body.style.overflow = "hidden";
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const container = dialogRef.current;
      if (!container) return;

      const focusable = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !container.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (isPhoneSheet) {
        document.body.style.overflow = previousOverflow;
      }
    };
  }, [onClose]);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    messagesEndRef.current?.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "end",
    });
  }, [messages.length, isSending, errorKind]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSend();
  }

  function handleTextareaKeyDown(
    event: ReactKeyboardEvent<HTMLTextAreaElement>,
  ) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      onSend();
    }
  }

  const trimmedLength = inputText.trim().length;
  const isComposerDisabled = isSending || messageLimitReached;
  const canSend = !isComposerDisabled && trimmedLength > 0;
  const visibleRemaining =
    remainingMessages !== null &&
    remainingMessages > 0 &&
    remainingMessages <= 5 &&
    !messageLimitReached
      ? remainingMessages
      : null;
  const showCharCounter = inputText.length >= COUNTER_SHOW_THRESHOLD;
  const headingText = storeName
    ? `${labels.title} · ${storeName}`
    : labels.title;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={disclosureId}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-card text-foreground focus:outline-none sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(70dvh,600px)] sm:w-[380px] sm:rounded-2xl sm:border sm:border-border sm:shadow-2xl"
    >
      {/* Header bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 bg-primary px-3.5 py-2.5 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <BotIcon className="size-5 shrink-0" aria-hidden="true" />
          <h2
            id={titleId}
            className="truncate text-sm font-bold sm:text-[15px]"
          >
            {headingText}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {(messages.length > 0 || messageLimitReached) && (
            <button
              type="button"
              onClick={onNewConversation}
              disabled={isSending}
              aria-label={labels.newConversation}
              title={labels.newConversation}
              className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none sm:size-10"
            >
              <RotateCcwIcon className="size-4" aria-hidden="true" />
            </button>
          )}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={labels.closeLabel}
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none motion-reduce:transition-none sm:size-10"
          >
            <XIcon className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Always-visible AI disclosure */}
      <p
        id={disclosureId}
        className="shrink-0 border-b border-border bg-muted px-3.5 py-2 text-xs leading-relaxed text-muted-foreground"
      >
        {labels.disclosure}
      </p>

      {/* Always-visible Talk to staff + store contact channels */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-border bg-card px-3.5 py-2">
        <button
          type="button"
          onClick={() => onHandoff()}
          className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-primary/35 bg-accent px-3 text-xs font-semibold text-primary-text transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9 dark:hover:bg-primary/25"
        >
          <HeadsetIcon className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{labels.talkToStaff}</span>
        </button>

        {contactLinks.map((link) => (
          <a
            key={link.kind}
            href={link.href}
            target={link.external ? "_blank" : undefined}
            rel={link.external ? "noopener noreferrer" : undefined}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
          >
            {renderContactIcon(link.kind)}
            <span>{getContactLabel(link.kind, labels)}</span>
          </a>
        ))}
      </div>

      {/* Message stream */}
      <div
        role="log"
        aria-label={labels.messagesLabel}
        aria-live="polite"
        aria-relevant="additions"
        className="min-h-0 flex-1 space-y-3.5 overflow-x-hidden overflow-y-auto bg-muted px-3.5 py-4"
      >
        {conversationRestarted && messages.length > 0 && (
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            {labels.conversationRestarted}
          </p>
        )}

        {messages.length === 0 ? (
          <div className="space-y-3.5">
            <div className="max-w-[92%] rounded-[14px] rounded-bl-[4px] border border-border bg-card px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
              {labels.greeting}
            </div>

            <div className="space-y-2" aria-label={labels.startersLabel}>
              {labels.starters.map((starter) => (
                <button
                  key={starter}
                  type="button"
                  disabled={isSending}
                  onClick={() => onSend(starter)}
                  className="block min-h-11 w-full cursor-pointer rounded-[12px] border border-border bg-card px-3.5 py-2 text-left text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none sm:min-h-10"
                >
                  {starter}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === "user";

            return (
              <div
                key={message.id}
                className={cn(
                  "flex min-w-0 flex-col gap-2",
                  isUser ? "items-end" : "items-start",
                )}
              >
                <span className="sr-only">
                  {isUser ? labels.youLabel : labels.assistantLabel}
                </span>

                <div
                  className={cn(
                    "max-w-[88%] rounded-[14px] px-3.5 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap",
                    isUser
                      ? "rounded-br-[4px] bg-primary text-primary-foreground"
                      : "rounded-bl-[4px] border border-border bg-card text-foreground",
                  )}
                >
                  {isUser
                    ? message.content
                    : parseChatMessageParts(message.content).map(
                        (part, index) =>
                          part.kind === "link" ? (
                            <Link
                              key={`${part.href}-${index}`}
                              href={part.href}
                              onClick={onNavigateLink}
                              className="font-semibold break-all text-primary-text underline underline-offset-2 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            >
                              {part.label}
                            </Link>
                          ) : (
                            <span key={index}>{part.value}</span>
                          ),
                      )}
                </div>

                {!isUser && message.products && message.products.length > 0 && (
                  <div className="w-full min-w-0">
                    <ChatProductStrip
                      products={message.products}
                      locale={locale}
                      currency={currency}
                      labels={{
                        productsHeading: labels.productsHeading,
                        quoteOnly: labels.quoteOnly,
                        originalPrice: labels.originalPrice,
                        outOfStock: labels.outOfStock,
                      }}
                      onSelectProduct={onNavigateLink}
                    />
                  </div>
                )}

                {!isUser && message.handoff && (
                  <div className="w-full max-w-[94%] space-y-2.5 rounded-[12px] border border-primary/35 bg-accent p-3 text-sm text-foreground">
                    <p className="font-semibold text-foreground">
                      {message.handoff.reason === "repair"
                        ? labels.handoffRepairHeading
                        : labels.handoffHeading}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onHandoff(
                          message.handoff?.summary,
                          message.handoff?.reason,
                        )
                      }
                      className="button-sheen inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-primary px-4 text-sm font-semibold text-primary-foreground press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none sm:min-h-10 sm:w-auto"
                    >
                      {message.handoff.reason === "repair" ? (
                        <WrenchIcon
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <HeadsetIcon
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span>
                        {message.handoff.reason === "repair"
                          ? labels.handoffRepairAction
                          : labels.handoffAction}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}

        {isSending && (
          <div
            role="status"
            className="inline-block rounded-[14px] rounded-bl-[4px] border border-border bg-card px-3.5 py-2 text-sm text-muted-foreground"
          >
            {labels.replying}
          </div>
        )}

        {errorKind === "unavailable" && (
          <div
            role="alert"
            className="space-y-2.5 rounded-[12px] border border-destructive/35 bg-destructive/5 p-3 text-sm text-foreground"
          >
            <div className="flex items-start gap-2 text-destructive">
              <AlertTriangleIcon
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <p className="font-medium">{labels.unavailable}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onHandoff(inputText.trim() || undefined)}
                className="button-sheen inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] bg-primary px-3.5 text-xs font-semibold text-primary-foreground press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
              >
                <HeadsetIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.handoffAction}</span>
              </button>

              {contactLinks.map((link) => (
                <a
                  key={link.kind}
                  href={link.href}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent hover:text-primary-text focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
                >
                  {renderContactIcon(link.kind)}
                  <span>{getContactLabel(link.kind, labels)}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        {(errorKind === "messageLimit" || messageLimitReached) && (
          <div
            role="alert"
            className="space-y-2.5 rounded-[12px] border border-primary/35 bg-accent p-3 text-sm text-foreground"
          >
            <p className="font-medium text-foreground">{labels.limitReached}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onHandoff()}
                className="button-sheen inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] bg-primary px-3.5 text-xs font-semibold text-primary-foreground press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-9"
              >
                <HeadsetIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span>{labels.handoffAction}</span>
              </button>
              <button
                type="button"
                onClick={onNewConversation}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-card px-3 text-xs font-semibold text-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none sm:min-h-9"
              >
                <RotateCcwIcon
                  className="size-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{labels.newConversation}</span>
              </button>
            </div>
          </div>
        )}

        {errorKind === "rateLimited" && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[12px] border border-destructive/35 bg-destructive/5 p-3 text-sm font-medium text-destructive"
          >
            <AlertTriangleIcon
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{labels.rateLimited}</p>
          </div>
        )}

        {errorKind === "invalid" && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[12px] border border-destructive/35 bg-destructive/5 p-3 text-sm font-medium text-destructive"
          >
            <AlertTriangleIcon
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <p>{labels.invalidMessage}</p>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Composer & privacy footer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 space-y-2 border-t border-border bg-card px-3.5 pt-2.5 pb-3"
      >
        {(visibleRemaining !== null || showCharCounter) && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            {visibleRemaining !== null ? (
              <span role="status">
                {formatTemplate(
                  visibleRemaining === 1
                    ? labels.remainingSingular
                    : labels.remainingPlural,
                  { count: visibleRemaining },
                )}
              </span>
            ) : (
              <span />
            )}
            {showCharCounter && (
              <span
                className={cn(
                  "price",
                  inputText.length >= MAX_CHAT_MESSAGE_LENGTH &&
                    "font-semibold text-destructive",
                )}
              >
                {inputText.length}/{MAX_CHAT_MESSAGE_LENGTH}
              </span>
            )}
          </div>
        )}

        <div className="flex items-end gap-2">
          <label htmlFor={inputId} className="sr-only">
            {labels.inputLabel}
          </label>
          <textarea
            id={inputId}
            rows={2}
            maxLength={MAX_CHAT_MESSAGE_LENGTH}
            disabled={isComposerDisabled}
            placeholder={labels.inputPlaceholder}
            value={inputText}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={handleTextareaKeyDown}
            className="max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-[10px] border border-input bg-card px-3 py-2 text-base leading-snug text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-muted/50 disabled:opacity-60 sm:text-sm"
          />

          <button
            type="submit"
            disabled={!canSend}
            aria-label={labels.send}
            className="button-sheen inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[12px] bg-primary text-primary-foreground press-3d hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 sm:size-10"
          >
            <SendHorizontalIcon className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="flex flex-wrap items-center justify-between gap-x-2 text-[11px] leading-snug text-muted-foreground">
          <span>{labels.privacyNotice}</span>
          <Link
            href={`/${locale}/policies/privacy`}
            onClick={onNavigateLink}
            className="inline-flex min-h-11 items-center font-medium text-primary-text underline underline-offset-2 hover:text-primary-hover-text focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:min-h-0"
          >
            {labels.privacyPolicy}
          </Link>
        </p>
      </form>
    </div>
  );
}
