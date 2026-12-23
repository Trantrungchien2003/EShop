import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearRepairDraft,
  getRepairDraftProblemSnapshot,
  getRepairDraftSessionIdSnapshot,
  MAX_REPAIR_DRAFT_LENGTH,
  readRepairDraft,
  REPAIR_DRAFT_STORAGE_KEY,
  saveRepairDraft,
  truncateRepairDraftProblem,
  type RepairDraftStorage,
} from "./repair-draft";

function createFakeStorage(
  initial: Record<string, string> = {},
): RepairDraftStorage & { data: Map<string, string> } {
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
  clearRepairDraft();
});

describe("truncateRepairDraftProblem", () => {
  it("trims whitespace and caps at 2,000 characters", () => {
    expect(truncateRepairDraftProblem("   ")).toBe("");
    expect(truncateRepairDraftProblem("  Máy in bị kẹt giấy  ")).toBe(
      "Máy in bị kẹt giấy",
    );

    const longText = "a".repeat(MAX_REPAIR_DRAFT_LENGTH + 150);
    expect(truncateRepairDraftProblem(longText)).toHaveLength(
      MAX_REPAIR_DRAFT_LENGTH,
    );
  });
});

describe("repair-draft storage", () => {
  const chatSessionId = "01234567-89AB-cdef-0123-456789abcdef";

  it("saves, reads, and clears a repair draft with chatSessionId", () => {
    const storage = createFakeStorage();
    const draft = { problem: "Máy in không lên nguồn", chatSessionId };

    expect(saveRepairDraft(draft, storage)).toBe(true);
    expect(storage.data.get(REPAIR_DRAFT_STORAGE_KEY)).toBe(
      JSON.stringify(draft),
    );
    expect(readRepairDraft(storage)).toEqual(draft);

    saveRepairDraft(draft);
    expect(getRepairDraftProblemSnapshot()).toBe("Máy in không lên nguồn");
    expect(getRepairDraftSessionIdSnapshot()).toBe(chatSessionId);

    clearRepairDraft(storage);
    expect(readRepairDraft(storage)).toBeNull();
  });

  it("drops invalid chatSessionId values on save and read", () => {
    const storage = createFakeStorage();
    saveRepairDraft(
      { problem: "Lỗi đầu in", chatSessionId: "not-a-guid" },
      storage,
    );
    expect(readRepairDraft(storage)).toStrictEqual({ problem: "Lỗi đầu in" });

    storage.setItem(
      REPAIR_DRAFT_STORAGE_KEY,
      JSON.stringify({ problem: "Lỗi đầu in", chatSessionId: "bad" }),
    );
    expect(readRepairDraft(storage)).toStrictEqual({ problem: "Lỗi đầu in" });
  });

  it("clears existing draft when saving empty problem text", () => {
    const storage = createFakeStorage({
      [REPAIR_DRAFT_STORAGE_KEY]: JSON.stringify({ problem: "Old" }),
    });

    expect(saveRepairDraft({ problem: "   " }, storage)).toBe(false);
    expect(storage.data.has(REPAIR_DRAFT_STORAGE_KEY)).toBe(false);
  });

  it("falls back to in-memory storage when sessionStorage.setItem throws", () => {
    const backing = createFakeStorage();
    const storage: RepairDraftStorage = {
      getItem: (key) => backing.getItem(key),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: (key) => backing.removeItem(key),
    };
    vi.stubGlobal("window", { sessionStorage: storage });

    expect(
      saveRepairDraft({ problem: "Đèn đỏ nhấp nháy", chatSessionId }),
    ).toBe(false);
    expect(readRepairDraft()).toEqual({
      problem: "Đèn đỏ nhấp nháy",
      chatSessionId,
    });
    expect(getRepairDraftSessionIdSnapshot()).toBe(chatSessionId);
  });
});
