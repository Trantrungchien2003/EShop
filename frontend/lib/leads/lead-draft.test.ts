import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearLeadDraft,
  getLeadDraftSessionIdSnapshot,
  LEAD_DRAFT_STORAGE_KEY,
  MAX_LEAD_DRAFT_LENGTH,
  readLeadDraft,
  saveLeadDraft,
  truncateLeadDraftMessage,
  type LeadDraftStorage,
} from "./lead-draft";

function createFakeStorage(
  initial: Record<string, string> = {},
): LeadDraftStorage & { data: Map<string, string> } {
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

afterEach(() => {
  vi.unstubAllGlobals();
  clearLeadDraft();
});

describe("truncateLeadDraftMessage", () => {
  it("trims whitespace and caps at 1,000 characters", () => {
    expect(truncateLeadDraftMessage("   ")).toBe("");
    expect(truncateLeadDraftMessage("  Cần báo giá 20 máy POS  ")).toBe(
      "Cần báo giá 20 máy POS",
    );

    const longMessage = "a".repeat(MAX_LEAD_DRAFT_LENGTH + 250);
    expect(truncateLeadDraftMessage(longMessage)).toHaveLength(
      MAX_LEAD_DRAFT_LENGTH,
    );
  });
});

describe("lead-draft storage", () => {
  const chatSessionId = "01234567-89AB-cdef-0123-456789abcdef";

  it("preserves a mixed-case GUID in storage and in memory", () => {
    const storage = createFakeStorage();
    const draft = { message: "Need quote", chatSessionId };
    saveLeadDraft(draft, storage);
    expect(readLeadDraft(storage)).toEqual(draft);
    saveLeadDraft(draft);
    expect(getLeadDraftSessionIdSnapshot()).toBe(chatSessionId);
    saveLeadDraft({ message: "Another quote" });
    expect(getLeadDraftSessionIdSnapshot()).toBeNull();
  });

  it.each([
    "bad",
    " " + chatSessionId,
    chatSessionId.slice(1),
    chatSessionId.replace("A", "G"),
  ])("drops invalid session id %s on save and read", (invalid) => {
    const storage = createFakeStorage();
    const draft = { message: "Need quote", chatSessionId: invalid };
    saveLeadDraft(draft, storage);
    expect(storage.data.get(LEAD_DRAFT_STORAGE_KEY)).toBe(
      JSON.stringify({ message: draft.message }),
    );
    storage.setItem(LEAD_DRAFT_STORAGE_KEY, JSON.stringify(draft));
    expect(readLeadDraft(storage)).toStrictEqual({ message: draft.message });
  });

  it("saves, reads, and clears a lead draft in sessionStorage", () => {
    const storage = createFakeStorage();

    expect(
      saveLeadDraft({ message: "  Cần báo giá 20 máy POS  " }, storage),
    ).toBe(true);
    expect(storage.data.get(LEAD_DRAFT_STORAGE_KEY)).toBe(
      JSON.stringify({ message: "Cần báo giá 20 máy POS" }),
    );
    expect(readLeadDraft(storage)).toEqual({
      message: "Cần báo giá 20 máy POS",
    });

    clearLeadDraft(storage);
    expect(storage.data.has(LEAD_DRAFT_STORAGE_KEY)).toBe(false);
    expect(readLeadDraft(storage)).toBeNull();
  });

  it("clears existing draft when saving an empty message", () => {
    const storage = createFakeStorage({
      [LEAD_DRAFT_STORAGE_KEY]: JSON.stringify({ message: "Old" }),
    });

    expect(saveLeadDraft({ message: "   " }, storage)).toBe(false);
    expect(storage.data.has(LEAD_DRAFT_STORAGE_KEY)).toBe(false);
    expect(readLeadDraft(storage)).toBeNull();
  });

  it("ignores malformed or invalid stored data", () => {
    expect(
      readLeadDraft(createFakeStorage({ [LEAD_DRAFT_STORAGE_KEY]: "{bad" })),
    ).toBeNull();
    expect(
      readLeadDraft(
        createFakeStorage({
          [LEAD_DRAFT_STORAGE_KEY]: JSON.stringify({ message: "   " }),
        }),
      ),
    ).toBeNull();
    expect(
      readLeadDraft(
        createFakeStorage({
          [LEAD_DRAFT_STORAGE_KEY]: JSON.stringify({ message: 123 }),
        }),
      ),
    ).toBeNull();
    expect(readLeadDraft(null)).toBeNull();
  });

  it("handles blocked storage gracefully without throwing", () => {
    const blocked: LeadDraftStorage = {
      getItem() {
        throw new Error("SecurityError");
      },
      setItem() {
        throw new Error("SecurityError");
      },
      removeItem() {
        throw new Error("SecurityError");
      },
    };

    expect(saveLeadDraft({ message: "Need quote" }, blocked)).toBe(false);
    expect(readLeadDraft(blocked)).toBeNull();
    expect(() => clearLeadDraft(blocked)).not.toThrow();
  });

  it("prefers in-memory draft after setItem fails on default sessionStorage", () => {
    const firstSessionId = "11111111-1111-1111-1111-111111111111";
    const secondSessionId = "22222222-2222-2222-2222-222222222222";
    const storedDraft = {
      message: "Old draft",
      chatSessionId: firstSessionId,
    };
    const nextDraft = {
      message: "New draft",
      chatSessionId: secondSessionId,
    };
    const backing = createFakeStorage({
      [LEAD_DRAFT_STORAGE_KEY]: JSON.stringify(storedDraft),
    });
    const storage: LeadDraftStorage = {
      getItem: (key) => backing.getItem(key),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: (key) => backing.removeItem(key),
    };
    vi.stubGlobal("window", { sessionStorage: storage });

    expect(saveLeadDraft(nextDraft)).toBe(false);
    expect(readLeadDraft()).toEqual(nextDraft);
    expect(getLeadDraftSessionIdSnapshot()).toBe(secondSessionId);
  });

  it("returns null after removeItem fails in clearLeadDraft on default sessionStorage", () => {
    const storedDraft = {
      message: "Old draft",
      chatSessionId,
    };
    const backing = createFakeStorage({
      [LEAD_DRAFT_STORAGE_KEY]: JSON.stringify(storedDraft),
    });
    const storage: LeadDraftStorage = {
      getItem: (key) => backing.getItem(key),
      setItem: (key, value) => backing.setItem(key, value),
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };
    vi.stubGlobal("window", { sessionStorage: storage });

    clearLeadDraft();
    expect(readLeadDraft()).toBeNull();
    expect(getLeadDraftSessionIdSnapshot()).toBeNull();
  });

  it("reads from default sessionStorage again after a subsequent save succeeds", () => {
    const firstSessionId = "11111111-1111-1111-1111-111111111111";
    const secondSessionId = "22222222-2222-2222-2222-222222222222";
    const thirdSessionId = "33333333-3333-3333-3333-333333333333";
    const storedDraft = {
      message: "Old draft",
      chatSessionId: firstSessionId,
    };
    const failedDraft = {
      message: "In-memory draft",
      chatSessionId: secondSessionId,
    };
    const recoveredDraft = {
      message: "Recovered draft",
      chatSessionId: thirdSessionId,
    };
    const externalDraft = {
      message: "Updated in storage",
      chatSessionId,
    };
    const backing = createFakeStorage({
      [LEAD_DRAFT_STORAGE_KEY]: JSON.stringify(storedDraft),
    });
    let failWrite = true;
    const storage: LeadDraftStorage = {
      getItem: (key) => backing.getItem(key),
      setItem: (key, value) => {
        if (failWrite) throw new Error("QuotaExceededError");
        backing.setItem(key, value);
      },
      removeItem: (key) => backing.removeItem(key),
    };
    vi.stubGlobal("window", { sessionStorage: storage });

    expect(saveLeadDraft(failedDraft)).toBe(false);
    expect(readLeadDraft()).toEqual(failedDraft);

    failWrite = false;
    expect(saveLeadDraft(recoveredDraft)).toBe(true);

    backing.setItem(LEAD_DRAFT_STORAGE_KEY, JSON.stringify(externalDraft));
    expect(readLeadDraft()).toEqual(externalDraft);
  });
});
