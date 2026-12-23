import { describe, expect, it } from "vitest";

import {
  applyChatReply,
  buildStaffHandoffSummary,
  CHAT_STORAGE_KEY,
  clearChatState,
  EMPTY_CHAT_STATE,
  MAX_STORED_CHAT_MESSAGES,
  readChatState,
  writeChatState,
  type ChatStorageLike,
  type StoredChatState,
} from "./chat-storage";
import type { ChatMessage } from "./types";

function createFakeStorage(
  initial: Record<string, string> = {},
): ChatStorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem(key) {
      return data.get(key) ?? null;
    },
    setItem(key, value) {
      data.set(key, value);
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

describe("chat-storage", () => {
  it("persists and restores sessionId, messages, and remainingMessages under eshop.chat", () => {
    const storage = createFakeStorage();
    const messages: ChatMessage[] = [
      { id: "1", role: "user", content: "Chào shop" },
      {
        id: "2",
        role: "assistant",
        content: "Xin chào! Bạn cần tìm thiết bị gì?",
        handoff: { reason: "quote", summary: "Khách hỏi báo giá" },
      },
      {
        id: "3",
        role: "assistant",
        content: "Bạn hãy gửi yêu cầu sửa chữa nhé.",
        handoff: { reason: "repair", summary: "Máy POS không lên màn hình" },
      },
    ];

    expect(
      writeChatState(
        {
          sessionId: "abc-123",
          messages,
          remainingMessages: 4,
          messageLimitReached: false,
        },
        storage,
      ),
    ).toBe(true);

    expect(storage.data.has(CHAT_STORAGE_KEY)).toBe(true);
    expect(readChatState(storage)).toEqual({
      sessionId: "abc-123",
      messages,
      remainingMessages: 4,
      messageLimitReached: false,
    });

    clearChatState(storage);
    expect(storage.data.has(CHAT_STORAGE_KEY)).toBe(false);
    expect(readChatState(storage)).toEqual({
      sessionId: null,
      messages: [],
      remainingMessages: null,
      messageLimitReached: false,
    });
  });

  it("caps stored messages at 60 newest entries", () => {
    const storage = createFakeStorage();
    const messages: ChatMessage[] = Array.from({ length: 75 }, (_, index) => ({
      id: `m-${index}`,
      role: index % 2 === 0 ? "user" : "assistant",
      content: `Message ${index}`,
    }));

    writeChatState(
      {
        sessionId: "s1",
        messages,
        remainingMessages: 5,
        messageLimitReached: false,
      },
      storage,
    );

    const restored = readChatState(storage);
    expect(restored.messages).toHaveLength(MAX_STORED_CHAT_MESSAGES);
    expect(restored.messages[0]?.id).toBe("m-15");
    expect(restored.messages[59]?.id).toBe("m-74");
  });

  it("recovers safely from corrupted or blocked storage", () => {
    expect(
      readChatState(createFakeStorage({ [CHAT_STORAGE_KEY]: "{bad-json" })),
    ).toEqual({
      sessionId: null,
      messages: [],
      remainingMessages: null,
      messageLimitReached: false,
    });

    const blocked: ChatStorageLike = {
      getItem() {
        throw new Error("Blocked");
      },
      setItem() {
        throw new Error("Blocked");
      },
      removeItem() {
        throw new Error("Blocked");
      },
    };

    expect(
      writeChatState(
        {
          sessionId: "s1",
          messages: [],
          remainingMessages: null,
          messageLimitReached: false,
        },
        blocked,
      ),
    ).toBe(false);
    expect(readChatState(blocked).messages).toEqual([]);
    expect(() => clearChatState(blocked)).not.toThrow();
  });
});

describe("buildStaffHandoffSummary", () => {
  it("returns empty string when there are no customer messages", () => {
    expect(buildStaffHandoffSummary([])).toBe("");
    expect(
      buildStaffHandoffSummary([
        { id: "1", role: "assistant", content: "Xin chào" },
      ]),
    ).toBe("");
  });

  it("joins the customer's recent messages and caps at 1,000 characters", () => {
    const messages: ChatMessage[] = [
      { id: "1", role: "user", content: "Tin 1" },
      { id: "2", role: "assistant", content: "Trả lời 1" },
      { id: "3", role: "user", content: "Tin 2" },
      { id: "4", role: "user", content: "Tin 3" },
      { id: "5", role: "user", content: "Tin 4" },
      { id: "6", role: "user", content: "Tin 5" },
      { id: "7", role: "user", content: "Tin 6" },
    ];

    expect(buildStaffHandoffSummary(messages)).toBe(
      "Tin 2\nTin 3\nTin 4\nTin 5\nTin 6",
    );

    const longSummary = buildStaffHandoffSummary(
      [
        { id: "a", role: "user", content: "x".repeat(700) },
        { id: "b", role: "user", content: "y".repeat(600) },
      ],
      1000,
    );
    expect(longSummary).toBe("y".repeat(600));
  });
});

describe("applyChatReply", () => {
  const oldUser: ChatMessage = { id: "u-1", role: "user", content: "Old Q" };
  const oldAssistant: ChatMessage = {
    id: "a-1",
    role: "assistant",
    content: "Old A",
    handoff: { reason: "quote", summary: "Old summary" },
  };
  const newUser: ChatMessage = { id: "u-2", role: "user", content: "New Q" };
  const newAssistant: ChatMessage = {
    id: "a-2",
    role: "assistant",
    content: "New A",
  };

  it("appends both messages when the session id stays the same", () => {
    const previous: StoredChatState = {
      sessionId: "session-1",
      messages: [oldUser, oldAssistant],
      remainingMessages: 5,
      messageLimitReached: false,
    };

    const result = applyChatReply(previous, newUser, newAssistant, {
      sessionId: "session-1",
      remainingMessages: 4,
    });

    expect(result).toEqual({
      restarted: false,
      state: {
        sessionId: "session-1",
        messages: [oldUser, oldAssistant, newUser, newAssistant],
        remainingMessages: 4,
        messageLimitReached: false,
      },
    });
  });

  it("keeps only the new exchange and reports restarted when the session id changes", () => {
    const previous: StoredChatState = {
      sessionId: "session-expired",
      messages: [oldUser, oldAssistant],
      remainingMessages: 5,
      messageLimitReached: false,
    };

    const result = applyChatReply(previous, newUser, newAssistant, {
      sessionId: "session-fresh",
      remainingMessages: 29,
    });

    expect(result).toEqual({
      restarted: true,
      state: {
        sessionId: "session-fresh",
        messages: [newUser, newAssistant],
        remainingMessages: 29,
        messageLimitReached: false,
      },
    });
  });

  it("appends without reporting restarted when previous session id is null", () => {
    const result = applyChatReply(EMPTY_CHAT_STATE, newUser, newAssistant, {
      sessionId: "session-first",
      remainingMessages: 29,
    });

    expect(result).toEqual({
      restarted: false,
      state: {
        sessionId: "session-first",
        messages: [newUser, newAssistant],
        remainingMessages: 29,
        messageLimitReached: false,
      },
    });
  });

  it("sets messageLimitReached when remainingMessages is 0", () => {
    const previous: StoredChatState = {
      sessionId: "session-1",
      messages: [oldUser, oldAssistant],
      remainingMessages: 1,
      messageLimitReached: false,
    };

    const result = applyChatReply(previous, newUser, newAssistant, {
      sessionId: "session-1",
      remainingMessages: 0,
    });

    expect(result.restarted).toBe(false);
    expect(result.state.remainingMessages).toBe(0);
    expect(result.state.messageLimitReached).toBe(true);
  });
});
