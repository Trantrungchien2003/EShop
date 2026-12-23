export const REPAIR_DRAFT_STORAGE_KEY = "eshop.repair-draft";
export const MAX_REPAIR_DRAFT_LENGTH = 2000;

export type RepairDraft = {
  problem: string;
  chatSessionId?: string;
};

const GUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

function normalizeDraft(
  problem: string,
  chatSessionId: unknown,
): RepairDraft | null {
  const trimmed = truncateRepairDraftProblem(problem);
  if (!trimmed) return null;
  return typeof chatSessionId === "string" && GUID_PATTERN.test(chatSessionId)
    ? { problem: trimmed, chatSessionId }
    : { problem: trimmed };
}

export type RepairDraftStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

let draftInMemory: RepairDraft | null = null;
let memoryOverridesStorage = false;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function getDefaultSessionStorage(): RepairDraftStorage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function resolveStorage(
  storage?: RepairDraftStorage | null,
): RepairDraftStorage | null {
  return storage === undefined ? getDefaultSessionStorage() : storage;
}

/** Trims and caps a repair draft problem description to at most 2,000 characters. */
export function truncateRepairDraftProblem(problem: string): string {
  const trimmed = problem.trim();
  if (!trimmed) return "";
  return trimmed.length <= MAX_REPAIR_DRAFT_LENGTH
    ? trimmed
    : trimmed.slice(0, MAX_REPAIR_DRAFT_LENGTH).trimEnd();
}

/**
 * Saves a repair draft in sessionStorage (with an in-memory fallback for the active tab
 * when storage is blocked). Empty problem text clears any existing draft instead.
 */
export function saveRepairDraft(
  draft: RepairDraft,
  storage?: RepairDraftStorage | null,
): boolean {
  const normalized = normalizeDraft(draft.problem, draft.chatSessionId);
  if (!normalized) {
    clearRepairDraft(storage);
    return false;
  }

  if (storage === undefined) {
    draftInMemory = normalized;
  }

  const target = resolveStorage(storage);
  let saved = false;
  if (target) {
    try {
      target.setItem(REPAIR_DRAFT_STORAGE_KEY, JSON.stringify(normalized));
      saved = true;
      if (storage === undefined) {
        memoryOverridesStorage = false;
      }
    } catch {
      saved = false;
      if (storage === undefined) {
        memoryOverridesStorage = true;
      }
    }
  }

  if (storage === undefined) {
    notifyListeners();
  }

  return saved;
}

/** Reads the saved repair draft from sessionStorage, or null when missing or invalid. */
export function readRepairDraft(
  storage?: RepairDraftStorage | null,
): RepairDraft | null {
  if (storage === undefined && memoryOverridesStorage) {
    return draftInMemory;
  }

  const target = resolveStorage(storage);
  if (target) {
    try {
      const raw = target.getItem(REPAIR_DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (
          typeof parsed === "object" &&
          parsed !== null &&
          !Array.isArray(parsed)
        ) {
          const record = parsed as Record<string, unknown>;
          if (typeof record.problem === "string") {
            const draft = normalizeDraft(record.problem, record.chatSessionId);
            if (draft) return draft;
          }
        }
      }
    } catch {
      // Ignore blocked or malformed storage and fall back below.
    }
  }

  return storage === undefined ? draftInMemory : null;
}

/** Removes any saved repair draft from sessionStorage and memory. */
export function clearRepairDraft(storage?: RepairDraftStorage | null): void {
  if (storage === undefined) {
    draftInMemory = null;
  }

  const target = resolveStorage(storage);
  if (target) {
    try {
      target.removeItem(REPAIR_DRAFT_STORAGE_KEY);
      if (storage === undefined) {
        memoryOverridesStorage = false;
      }
    } catch {
      if (storage === undefined) {
        memoryOverridesStorage = true;
      }
    }
  } else if (storage === undefined) {
    memoryOverridesStorage = false;
  }

  if (storage === undefined) {
    notifyListeners();
  }
}

/** Subscribes to in-tab repair draft updates for useSyncExternalStore. */
export function subscribeRepairDraft(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

/** Primitive snapshot for useSyncExternalStore on the client. */
export function getRepairDraftProblemSnapshot(): string | null {
  return readRepairDraft()?.problem ?? null;
}

export function getRepairDraftSessionIdSnapshot(): string | null {
  return readRepairDraft()?.chatSessionId ?? null;
}

/** Server snapshot for useSyncExternalStore (always null during SSR). */
export function getRepairDraftServerSnapshot(): string | null {
  return null;
}
