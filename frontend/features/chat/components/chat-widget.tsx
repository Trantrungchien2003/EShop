"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "cn";
import { BotIcon } from "lucide-react";
import { useRouter } from "next/navigation";

import type { Locale } from "@/lib/i18n/locales";
import { saveLeadDraft } from "@/lib/leads/lead-draft";
import { getCurrency, type Region } from "@/lib/region/region";
import { saveRepairDraft } from "@/lib/repairs/repair-draft";
import { getFloatingContactLinks } from "@/lib/store/contact-links";
import type { PublicStoreInfo } from "@/lib/store/types";

import {
  fetchChatStatus,
  getChatApiCurrency,
  MAX_CHAT_MESSAGE_LENGTH,
  sendChatMessage,
  type SendChatResult,
} from "../chat-api";
import {
  applyChatReply,
  buildStaffHandoffSummary,
  clearChatState,
  EMPTY_CHAT_STATE,
  readChatState,
  trimChatMessages,
  writeChatState,
  type StoredChatState,
} from "../chat-storage";
import type {
  ChatHandoffReason,
  ChatMessage,
  ChatWidgetLabels,
} from "../types";
import { ChatPanel, type ChatPanelError } from "./chat-panel";

type ChatWidgetProps = {
  locale: Locale;
  region: Region;
  initialStore: PublicStoreInfo | null;
  labels: ChatWidgetLabels;
};

let messageIdCounter = 0;

function nextMessageId(prefix: string): string {
  messageIdCounter += 1;
  return `${prefix}-${Date.now()}-${messageIdCounter}`;
}

export function ChatWidget({
  locale,
  region,
  initialStore,
  labels,
}: ChatWidgetProps) {
  const router = useRouter();
  const [available, setAvailable] = useState(false);
  const [store, setStore] = useState<PublicStoreInfo | null>(initialStore);
  const [isOpen, setIsOpen] = useState(false);
  const [chatState, setChatState] = useState<StoredChatState>(() => ({
    ...EMPTY_CHAT_STATE,
    messages: [],
  }));
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [conversationRestarted, setConversationRestarted] = useState(false);
  const [errorKind, setErrorKind] = useState<ChatPanelError>(null);

  const launcherRef = useRef<HTMLButtonElement>(null);
  const initialStoreRef = useRef(initialStore);
  const sendingRef = useRef(false);
  const wasOpenRef = useRef(false);
  const requestControllerRef = useRef<AbortController | null>(null);

  // Check once on mount whether the assistant is turned on. Show nothing until it answers available: true.
  useEffect(() => {
    const controller = new AbortController();

    fetchChatStatus(controller.signal).then((status) => {
      if (controller.signal.aborted || !status.available) return;
      setChatState(readChatState());
      setAvailable(true);

      if (!initialStoreRef.current) {
        fetch("/api/store", { signal: controller.signal })
          .then((response) => (response.ok ? response.json() : null))
          .then((data: PublicStoreInfo | null) => {
            if (!controller.signal.aborted && data) {
              setStore(data);
            }
          })
          .catch(() => {
            // Contact details stay optional if the store endpoint fails.
          });
      }
    });

    return () => {
      controller.abort();
    };
  }, []);

  // Restore focus to the launcher button when the dialog closes.
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      launcherRef.current?.focus();
    }
  }, [isOpen]);

  // Cancel any in-flight message request on unmount.
  useEffect(() => {
    return () => {
      requestControllerRef.current?.abort();
    };
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
  }, []);

  function handleNavigateLink() {
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      setIsOpen(false);
    }
  }

  function handleHandoff(explicitSummary?: string, reason?: ChatHandoffReason) {
    const summary =
      explicitSummary?.trim() || buildStaffHandoffSummary(chatState.messages);
    if (reason === "repair") {
      saveRepairDraft({
        problem: summary,
        chatSessionId: chatState.sessionId ?? undefined,
      });
      setIsOpen(false);
      router.push(`/${locale}/repair-request?from=chat`);
      return;
    }
    saveLeadDraft({
      message: summary,
      chatSessionId: chatState.sessionId ?? undefined,
    });
    setIsOpen(false);
    router.push(`/${locale}/quote-request?from=chat`);
  }

  function handleNewConversation() {
    if (sendingRef.current) return;
    clearChatState();
    setChatState({ ...EMPTY_CHAT_STATE, messages: [] });
    setConversationRestarted(false);
    setErrorKind(null);
  }

  async function handleSend(presetMessage?: string) {
    if (sendingRef.current || chatState.messageLimitReached) return;

    const raw = presetMessage !== undefined ? presetMessage : inputText;
    const trimmed = raw.trim();
    if (!trimmed) return;

    if (trimmed.length > MAX_CHAT_MESSAGE_LENGTH) {
      setErrorKind("invalid");
      return;
    }

    const previousInput = presetMessage !== undefined ? inputText : raw;
    const userMessage: ChatMessage = {
      id: nextMessageId("user"),
      role: "user",
      content: trimmed,
    };

    const previousState = chatState;
    const optimisticMessages = trimChatMessages([
      ...previousState.messages,
      userMessage,
    ]);

    sendingRef.current = true;
    setIsSending(true);
    setErrorKind(null);
    setChatState({
      ...previousState,
      messages: optimisticMessages,
    });
    if (presetMessage === undefined) {
      setInputText("");
    }

    const controller = new AbortController();
    requestControllerRef.current = controller;

    let result: SendChatResult;
    try {
      result = await sendChatMessage({
        sessionId: previousState.sessionId,
        language: locale,
        currency: getChatApiCurrency(region),
        message: trimmed,
        signal: controller.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        sendingRef.current = false;
        return;
      }
      result = { status: "unavailable" };
    }

    requestControllerRef.current = null;
    sendingRef.current = false;
    setIsSending(false);

    if (result.status === "ok") {
      const assistantMessage: ChatMessage = {
        id: nextMessageId("assistant"),
        role: "assistant",
        content: result.data.reply,
        products:
          result.data.products.length > 0 ? result.data.products : undefined,
        handoff: result.data.handoff,
      };
      const { state: nextState, restarted } = applyChatReply(
        previousState,
        userMessage,
        assistantMessage,
        result.data,
      );
      setChatState(nextState);
      if (restarted) {
        setConversationRestarted(true);
      }
      writeChatState(nextState);
      return;
    }

    // Restore the conversation before the failed send and keep the customer's text in the input box.
    setInputText(presetMessage !== undefined ? trimmed : previousInput);

    if (result.status === "messageLimit") {
      const cappedState: StoredChatState = {
        ...previousState,
        remainingMessages: 0,
        messageLimitReached: true,
      };
      setChatState(cappedState);
      writeChatState(cappedState);
      setErrorKind("messageLimit");
      return;
    }

    setChatState(previousState);

    if (result.status === "rateLimited") {
      setErrorKind("rateLimited");
      return;
    }

    if (result.status === "invalid") {
      setErrorKind("invalid");
      return;
    }

    setErrorKind("unavailable");
  }

  if (!available) return null;

  const activeStore = initialStore ?? store;
  const contactLinks = getFloatingContactLinks(activeStore, region);
  const currency = getCurrency(region);
  const storeName = activeStore?.storeName?.trim() || null;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        tabIndex={isOpen ? -1 : 0}
        onClick={() => setIsOpen(true)}
        className={cn(
          "button-sheen pointer-events-auto inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground shadow-lg transition-colors hover:bg-(--primary-hover) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none",
          isOpen && "pointer-events-none invisible",
        )}
      >
        <BotIcon className="size-5 shrink-0" aria-hidden="true" />
        <span>{labels.launcher}</span>
      </button>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <ChatPanel
            locale={locale}
            currency={currency}
            storeName={storeName}
            contactLinks={contactLinks}
            messages={chatState.messages}
            inputText={inputText}
            isSending={isSending}
            conversationRestarted={conversationRestarted}
            remainingMessages={chatState.remainingMessages}
            messageLimitReached={chatState.messageLimitReached}
            errorKind={errorKind}
            labels={labels}
            onInputChange={(value) => {
              setInputText(value);
              if (errorKind === "invalid") setErrorKind(null);
            }}
            onSend={(text) => void handleSend(text)}
            onNewConversation={handleNewConversation}
            onHandoff={handleHandoff}
            onNavigateLink={handleNavigateLink}
            onClose={handleClose}
          />,
          document.body,
        )}
    </>
  );
}
