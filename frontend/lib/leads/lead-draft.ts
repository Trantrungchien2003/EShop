export const LEAD_DRAFT_STORAGE_KEY = "eshop.lead-draft";
export const MAX_LEAD_DRAFT_LENGTH = 1000;

export type LeadDraft = {
  message: string;
};

export type LeadDraftStorage = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem"
>;

let draftInMemory: LeadDraft | null = null;
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

function getDefaultSessionStorage(): LeadDraftStorage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function resolveStorage(
  storage?: LeadDraftStorage | null,
): LeadDraftStorage | null {
  return storage === undefined ? getDefaultSessionStorage() : storage;
}

/** Trims and caps a lead draft message to at most 1,000 characters. */
export function truncateLeadDraftMessage(message: string): string {
  const trimmed = message.trim();
  if (!trimmed) return "";
  return trimmed.length <= MAX_LEAD_DRAFT_LENGTH
    ? trimmed
    : trimmed.slice(0, MAX_LEAD_DRAFT_LENGTH).trimEnd();
}

/**
 * Saves a lead draft in sessionStorage (with an in-memory fallback for the active tab
 * when storage is blocked). Empty messages clear any existing draft instead.
 */
export function saveLeadDraft(
  draft: LeadDraft,
  storage?: LeadDraftStorage | null,
): boolean {
  const message = truncateLeadDraftMessage(draft.message);
  if (!message) {
    clearLeadDraft(storage);
    return false;
  }

  const normalized: LeadDraft = { message };
  if (storage === undefined) {
    draftInMemory = normalized;
  }

  const target = resolveStorage(storage);
  let saved = false;
  if (target) {
    try {
      target.setItem(LEAD_DRAFT_STORAGE_KEY, JSON.stringify(normalized));
      saved = true;
    } catch {
      saved = false;
    }
  }

  if (storage === undefined) {
    notifyListeners();
  }

  return saved;
}

/** Reads the saved lead draft from sessionStorage, or null when missing or invalid. */
export function readLeadDraft(
  storage?: LeadDraftStorage | null,
): LeadDraft | null {
  const target = resolveStorage(storage);
  if (target) {
    try {
      const raw = target.getItem(LEAD_DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (
          typeof parsed === "object" &&
          parsed !== null &&
          !Array.isArray(parsed)
        ) {
          const record = parsed as Record<string, unknown>;
          if (typeof record.message === "string") {
            const message = truncateLeadDraftMessage(record.message);
            if (message) return { message };
          }
        }
      }
    } catch {
      // Ignore blocked or malformed storage and fall back below.
    }
  }

  return storage === undefined ? draftInMemory : null;
}

/** Removes any saved lead draft from sessionStorage and memory. */
export function clearLeadDraft(storage?: LeadDraftStorage | null): void {
  if (storage === undefined) {
    draftInMemory = null;
  }

  const target = resolveStorage(storage);
  if (target) {
    try {
      target.removeItem(LEAD_DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors when clearing.
    }
  }

  if (storage === undefined) {
    notifyListeners();
  }
}

/** Subscribes to in-tab lead draft updates for useSyncExternalStore. */
export function subscribeLeadDraft(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

/** Primitive snapshot for useSyncExternalStore on the client. */
export function getLeadDraftMessageSnapshot(): string | null {
  return readLeadDraft()?.message ?? null;
}

/** Server snapshot for useSyncExternalStore (always null during SSR). */
export function getLeadDraftServerSnapshot(): string | null {
  return null;
}
