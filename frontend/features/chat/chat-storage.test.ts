import { describe, expect, it } from "vitest";

import {
  buildStaffHandoffSummary,
  CHAT_STORAGE_KEY,
  clearChatState,
  MAX_STORED_CHAT_MESSAGES,
  readChatState,
  writeChatState,
  type ChatStorageLike,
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
