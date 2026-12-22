export const CHATS_PATH = "/admin/chats";
export const CHATS_PAGE_SIZE = 20;

export type ChatFilters = {
  handedOff: boolean;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

const MAX_CHAT_NUMBER = 2147483647;
const CHAT_NUMBER_PATTERN = /^[1-9]\d{0,9}$/;

/** Parses a positive 32-bit integer chat number from a route parameter. */
export function parseChatNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!CHAT_NUMBER_PATTERN.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return parsed <= MAX_CHAT_NUMBER ? parsed : null;
}

/** Reads chat list filters from the address bar, ignoring invalid or repeated values. */
export function readChatFilters(params: SearchParams): ChatFilters {
  const read = (name: string) => {
    const value = params[name];
    return typeof value === "string" ? value.trim() : "";
  };

  const handedOffText = read("handedOff");
  const pageText = read("page");

  return {
    handedOff: handedOffText === "true",
    page: /^[1-9]\d{0,4}$/.test(pageText) ? Number(pageText) : 1,
  };
}

/** Builds a clean query string for the browser address bar, omitting default values. */
export function toChatQueryString(filters: ChatFilters): string {
  const query = new URLSearchParams();
  if (filters.handedOff) query.set("handedOff", "true");
  if (filters.page > 1) query.set("page", String(filters.page));
  return query.size > 0 ? `?${query}` : "";
}

/** Builds the query string for GET /api/admin/chats. */
export function toChatApiQueryString(filters: ChatFilters): string {
  const query = new URLSearchParams();
  query.set("handedOff", filters.handedOff ? "true" : "false");
  query.set("page", String(filters.page));
  query.set("pageSize", String(CHATS_PAGE_SIZE));
  return `?${query}`;
}
