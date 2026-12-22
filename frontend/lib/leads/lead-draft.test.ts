import { afterEach, describe, expect, it } from "vitest";

import {
  clearLeadDraft,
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
});
