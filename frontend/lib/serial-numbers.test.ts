import { describe, expect, it } from "vitest";

import {
  findDuplicateSerials,
  formatSerialListPreview,
  isValidSerialNumber,
  MAX_SERIAL_LENGTH,
  normalizeSerialNumber,
  parseSerialLines,
  readSerialNumbersFromPayload,
} from "./serial-numbers";

describe("normalizeSerialNumber", () => {
  it("trims whitespace and converts to uppercase", () => {
    expect(normalizeSerialNumber("  sn-001/a_2.b  ")).toBe("SN-001/A_2.B");
    expect(normalizeSerialNumber("\t  abc123 \r\n")).toBe("ABC123");
    expect(normalizeSerialNumber("   ")).toBe("");
  });

  it("uppercases only a-z, so other letters stay invalid as on the server", () => {
    expect(normalizeSerialNumber("aß1")).toBe("Aß1");
    expect(isValidSerialNumber("aß1")).toBe(false);
    expect(isValidSerialNumber("ı1")).toBe(false);
  });
});

describe("isValidSerialNumber", () => {
  it("accepts valid serial numbers up to 100 characters", () => {
    expect(isValidSerialNumber("A")).toBe(true);
    expect(isValidSerialNumber("9")).toBe(true);
    expect(isValidSerialNumber("  sn-2026_01/a.b  ")).toBe(true);
    expect(isValidSerialNumber("A".repeat(MAX_SERIAL_LENGTH))).toBe(true);
  });

  it("rejects empty, overlong, or malformed serial numbers", () => {
    expect(isValidSerialNumber("")).toBe(false);
    expect(isValidSerialNumber("   ")).toBe(false);
    expect(isValidSerialNumber("-SN001")).toBe(false);
    expect(isValidSerialNumber(".SN001")).toBe(false);
    expect(isValidSerialNumber("_SN001")).toBe(false);
    expect(isValidSerialNumber("/SN001")).toBe(false);
    expect(isValidSerialNumber("SN 001")).toBe(false);
    expect(isValidSerialNumber("SN@001")).toBe(false);
    expect(isValidSerialNumber("MÁY-01")).toBe(false);
    expect(isValidSerialNumber("A".repeat(MAX_SERIAL_LENGTH + 1))).toBe(false);
  });
});

describe("findDuplicateSerials", () => {
  it("detects duplicates case-insensitively and ignores blanks", () => {
    expect(
      findDuplicateSerials([
        "sn-01",
        " ",
        "SN-02",
        " SN-01 ",
        "sn-03",
        "SN-02",
        "sn-01",
      ]),
    ).toEqual(["SN-01", "SN-02"]);
  });

  it("returns an empty array when all serials are unique", () => {
    expect(findDuplicateSerials(["SN-01", "SN-02", "SN-03"])).toEqual([]);
  });
});

describe("parseSerialLines", () => {
  it("splits lines on LF and CRLF, ignores blanks, normalizes, and reports invalid/duplicates", () => {
    const parsed = parseSerialLines(
      "\n  sn-001 \r\n\r\nSN-002\n  sn-001\n-bad\nSN@3\n-bad\n  \n",
    );

    expect(parsed).toEqual({
      lines: ["SN-001", "SN-002", "SN-001", "-BAD", "SN@3", "-BAD"],
      valid: ["SN-001", "SN-002"],
      invalid: ["-BAD", "SN@3"],
      duplicates: ["SN-001", "-BAD"],
    });
  });

  it("returns empty arrays for blank input", () => {
    expect(parseSerialLines("  \n\r\n  ")).toEqual({
      lines: [],
      valid: [],
      invalid: [],
      duplicates: [],
    });
  });
});

describe("formatSerialListPreview", () => {
  it("joins short lists completely and truncates long lists with a count", () => {
    expect(formatSerialListPreview(["SN-1", "SN-2"], 3)).toBe("SN-1, SN-2");
    expect(formatSerialListPreview(["SN-1", "SN-2", "SN-3", "SN-4"], 2)).toBe(
      "SN-1, SN-2 và 2 số khác",
    );
  });
});

describe("readSerialNumbersFromPayload", () => {
  it("normalizes string entries and ignores non-strings or non-arrays", () => {
    expect(
      readSerialNumbersFromPayload([" sn-1 ", 42, "", "SN-2", null]),
    ).toEqual(["SN-1", "SN-2"]);
    expect(readSerialNumbersFromPayload(null)).toEqual([]);
    expect(readSerialNumbersFromPayload("SN-1")).toEqual([]);
  });
});
