import { expect, it } from "vitest";

import { formatFileSize } from "./format-file-size";

it.each([
  [0, "0 B"],
  [512, "512 B"],
  [1024, "1 KB"],
  [1536, "1,5 KB"],
  [1024 * 1024, "1 MB"],
  [5242880, "5 MB"],
  [1.25 * 1024 * 1024, "1,3 MB"],
])("formats %i bytes as %s", (bytes, expected) => {
  expect(formatFileSize(bytes)).toBe(expected);
});
