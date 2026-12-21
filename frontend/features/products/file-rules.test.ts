import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  DOWNLOAD_EXTENSIONS,
  findDownloadProblem,
  findImageProblem,
  findImportProblem,
  IMAGE_EXTENSIONS,
  IMPORT_EXTENSIONS,
  MAX_DOWNLOAD_BYTES,
  MAX_DOWNLOADS,
  MAX_IMAGE_BYTES,
  MAX_IMAGES,
  MAX_IMPORT_BYTES,
} from "./file-rules";

describe("findImageProblem", () => {
  it.each(IMAGE_EXTENSIONS)("allows %s", (extension) => {
    expect(
      findImageProblem({ name: `photo${extension}`, size: 1024 }),
    ).toBeNull();
  });

  it("allows uppercase extensions", () => {
    expect(findImageProblem({ name: "PHOTO.JPG", size: 1024 })).toBeNull();
  });

  it("rejects wrong extensions", () => {
    expect(findImageProblem({ name: "manual.pdf", size: 1024 })).toContain(
      "manual.pdf",
    );
  });

  it("rejects names without an extension", () => {
    expect(findImageProblem({ name: "photo", size: 1024 })).toContain("photo");
  });

  it("rejects empty files", () => {
    expect(findImageProblem({ name: "empty.png", size: 0 })).toContain(
      "empty.png",
    );
  });

  it("allows the exact size limit and rejects one byte over", () => {
    expect(
      findImageProblem({ name: "exact.webp", size: MAX_IMAGE_BYTES }),
    ).toBeNull();
    expect(
      findImageProblem({ name: "large.webp", size: MAX_IMAGE_BYTES + 1 }),
    ).toContain("large.webp");
  });
});

describe("findDownloadProblem", () => {
  it.each(DOWNLOAD_EXTENSIONS)("allows %s", (extension) => {
    expect(
      findDownloadProblem({ name: `driver${extension}`, size: 1024 }),
    ).toBeNull();
  });

  it("allows uppercase extensions", () => {
    expect(findDownloadProblem({ name: "DRIVER.PDF", size: 1024 })).toBeNull();
  });

  it("rejects wrong extensions", () => {
    expect(findDownloadProblem({ name: "photo.jpg", size: 1024 })).toContain(
      "photo.jpg",
    );
  });

  it("rejects names without an extension", () => {
    expect(findDownloadProblem({ name: "driver", size: 1024 })).toContain(
      "driver",
    );
  });

  it("rejects empty files", () => {
    expect(findDownloadProblem({ name: "empty.zip", size: 0 })).toContain(
      "empty.zip",
    );
  });

  it("allows the exact size limit and rejects one byte over", () => {
    expect(
      findDownloadProblem({ name: "exact.zip", size: MAX_DOWNLOAD_BYTES }),
    ).toBeNull();
    expect(
      findDownloadProblem({
        name: "large.zip",
        size: MAX_DOWNLOAD_BYTES + 1,
      }),
    ).toContain("large.zip");
  });
});

it("matches the limits in the backend FileRules", () => {
  const source = readFileSync(
    new URL(
      "../../../backend/Shop.Application/Files/FileRules.cs",
      import.meta.url,
    ),
    "utf8",
  );

  expect(MAX_IMAGE_BYTES).toBe(readCsharpNumber(source, "MaxImageBytes"));
  expect(MAX_DOWNLOAD_BYTES).toBe(readCsharpNumber(source, "MaxDownloadBytes"));
  expect(MAX_IMPORT_BYTES).toBe(readCsharpNumber(source, "MaxImportBytes"));
  expect(MAX_IMAGES).toBe(readCsharpNumber(source, "MaxImages"));
  expect(MAX_DOWNLOADS).toBe(readCsharpNumber(source, "MaxDownloads"));
});

describe("findImportProblem", () => {
  it.each(IMPORT_EXTENSIONS)("allows %s", (extension) => {
    expect(
      findImportProblem({ name: `products${extension}`, size: 1024 }),
    ).toBeNull();
  });

  it("allows uppercase extensions", () => {
    expect(findImportProblem({ name: "PRODUCTS.XLSX", size: 1024 })).toBeNull();
  });

  it("rejects wrong extensions", () => {
    expect(findImportProblem({ name: "manual.pdf", size: 1024 })).toContain(
      "manual.pdf",
    );
  });

  it("rejects names without an extension", () => {
    expect(findImportProblem({ name: "products", size: 1024 })).toContain(
      "products",
    );
  });

  it("rejects empty files", () => {
    expect(findImportProblem({ name: "empty.csv", size: 0 })).toContain(
      "empty.csv",
    );
  });

  it("allows the exact size limit and rejects one byte over", () => {
    expect(
      findImportProblem({ name: "exact.xlsx", size: MAX_IMPORT_BYTES }),
    ).toBeNull();
    expect(
      findImportProblem({ name: "large.xlsx", size: MAX_IMPORT_BYTES + 1 }),
    ).toContain("large.xlsx");
  });
});

function readCsharpNumber(source: string, name: string): number {
  const match = source.match(
    new RegExp(`public const (?:int|long) ${name} = ([^;]+);`),
  );
  const expression = match?.[1];
  if (!expression) {
    throw new Error(`Missing ${name} in FileRules.cs`);
  }
  return expression
    .split("*")
    .map((part) => Number(part.replaceAll("_", "").trim()))
    .reduce((product, factor) => product * factor, 1);
}
