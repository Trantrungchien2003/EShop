import { describe, expect, it, vi } from "vitest";

import { generateRequestId, resolveRequestId } from "./request-id";

const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("generateRequestId", () => {
  it("uses crypto.randomUUID when available", () => {
    const id = generateRequestId({
      randomUUID: () => "11111111-2222-4333-8444-555555555555",
    });
    expect(id).toBe("11111111-2222-4333-8444-555555555555");
  });

  it("falls back to crypto.getRandomValues and produces an RFC 4122 v4 UUID", () => {
    const id = generateRequestId({
      getRandomValues<T extends ArrayBufferView | null>(array: T): T {
        if (array instanceof Uint8Array) {
          for (let index = 0; index < array.length; index += 1) {
            array[index] = index * 13;
          }
        }
        return array;
      },
    });
    expect(id).toMatch(UUID_V4_PATTERN);
  });

  it("produces an RFC 4122 v4 UUID even when crypto is unavailable", () => {
    expect(generateRequestId(null)).toMatch(UUID_V4_PATTERN);
  });
});

describe("resolveRequestId", () => {
  it("reuses the previous requestId when the payload key is unchanged", () => {
    const createId = vi
      .fn<() => string>()
      .mockReturnValueOnce("id-1")
      .mockReturnValueOnce("id-2");

    const first = resolveRequestId(null, '{"a":1}', createId);
    const second = resolveRequestId(first, '{"a":1}', createId);

    expect(first.requestId).toBe("id-1");
    expect(second.requestId).toBe("id-1");
    expect(createId).toHaveBeenCalledTimes(1);
  });

  it("mints a new requestId when the payload key changes", () => {
    const createId = vi
      .fn<() => string>()
      .mockReturnValueOnce("id-1")
      .mockReturnValueOnce("id-2");

    const first = resolveRequestId(null, '{"a":1}', createId);
    const second = resolveRequestId(first, '{"a":2}', createId);

    expect(second.requestId).toBe("id-2");
    expect(createId).toHaveBeenCalledTimes(2);
  });
});
