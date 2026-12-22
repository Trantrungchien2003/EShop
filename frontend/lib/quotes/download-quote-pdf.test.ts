import { describe, expect, it } from "vitest";

import { readPdfFileName } from "./download-quote-pdf";

describe("readPdfFileName", () => {
  it("takes the plain file name the API gives", () => {
    expect(
      readPdfFileName(
        "attachment; filename=bao-gia-20261222.pdf; filename*=UTF-8''bao-gia-20261222.pdf",
        "bao-gia.pdf",
      ),
    ).toBe("bao-gia-20261222.pdf");
    expect(
      readPdfFileName('attachment; filename="quote-20261222.pdf"', "quote.pdf"),
    ).toBe("quote-20261222.pdf");
  });

  it("falls back when the name is missing or unusual", () => {
    expect(readPdfFileName(null, "quote.pdf")).toBe("quote.pdf");
    expect(readPdfFileName("attachment", "quote.pdf")).toBe("quote.pdf");
    expect(
      readPdfFileName('attachment; filename="../evil.exe"', "quote.pdf"),
    ).toBe("quote.pdf");
  });
});
