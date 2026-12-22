import { describe, expect, it } from "vitest";

import {
  parseChatNumber,
  readChatFilters,
  toChatApiQueryString,
  toChatQueryString,
  type ChatFilters,
} from "./chat-filters";

describe("parseChatNumber", () => {
  it("parses trimmed positive 32-bit integers", () => {
    expect(parseChatNumber("1")).toBe(1);
    expect(parseChatNumber(" 42 ")).toBe(42);
    expect(parseChatNumber("2147483647")).toBe(2147483647);
  });

  it("returns null for invalid, out-of-range, or GUID values", () => {
    expect(parseChatNumber("")).toBeNull();
    expect(parseChatNumber("   ")).toBeNull();
    expect(parseChatNumber("0")).toBeNull();
    expect(parseChatNumber("01")).toBeNull();
    expect(parseChatNumber("-1")).toBeNull();
    expect(parseChatNumber("+1")).toBeNull();
    expect(parseChatNumber("1.5")).toBeNull();
    expect(parseChatNumber("1e3")).toBeNull();
    expect(parseChatNumber("2147483648")).toBeNull();
    expect(parseChatNumber("99999999999")).toBeNull();
    expect(parseChatNumber("11111111-2222-4333-8444-555555555555")).toBeNull();
  });
});

describe("readChatFilters", () => {
  it("returns defaults when params are empty", () => {
    expect(readChatFilters({})).toEqual({ handedOff: false, page: 1 });
  });

  it("reads valid handedOff and page values", () => {
    expect(readChatFilters({ handedOff: " true ", page: "3" })).toEqual({
      handedOff: true,
      page: 3,
    });
    expect(readChatFilters({ handedOff: "false", page: "1" })).toEqual({
      handedOff: false,
      page: 1,
    });
  });

  it("ignores invalid or repeated query values", () => {
    expect(
      readChatFilters({
        handedOff: "TRUE",
        page: "0",
      }),
    ).toEqual({ handedOff: false, page: 1 });

    expect(
      readChatFilters({
        handedOff: "yes",
        page: "100000",
      }),
    ).toEqual({ handedOff: false, page: 1 });

    expect(
      readChatFilters({
        handedOff: ["true", "false"],
        page: ["2", "3"],
      }),
    ).toEqual({ handedOff: false, page: 1 });
  });
});

describe("toChatQueryString and toChatApiQueryString", () => {
  it("omits defaults and round-trips with readChatFilters", () => {
    expect(toChatQueryString({ handedOff: false, page: 1 })).toBe("");

    const cases: ChatFilters[] = [
      { handedOff: false, page: 1 },
      { handedOff: true, page: 1 },
      { handedOff: false, page: 2 },
      { handedOff: true, page: 4 },
    ];

    for (const filters of cases) {
      const query = toChatQueryString(filters);
      const parsed = Object.fromEntries(new URLSearchParams(query));
      expect(readChatFilters(parsed)).toEqual(filters);
    }
  });

  it("always includes handedOff, page, and pageSize=20 for the API", () => {
    expect(toChatApiQueryString({ handedOff: false, page: 1 })).toBe(
      "?handedOff=false&page=1&pageSize=20",
    );
    expect(toChatApiQueryString({ handedOff: true, page: 3 })).toBe(
      "?handedOff=true&page=3&pageSize=20",
    );
  });
});
