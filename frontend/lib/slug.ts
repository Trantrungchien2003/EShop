/** Same rule as Slug.Pattern in the API. */
export const SLUG_PATTERN = "[a-z0-9]+(-[a-z0-9]+)*";
export const SLUG_MAX_LENGTH = 120;

/** "Máy in nhiệt 80mm" becomes "may-in-nhiet-80mm". Empty when the text has no letters or digits. */
export function createSlug(text: string, maxLength = SLUG_MAX_LENGTH): string {
  return (
    text
      .toLowerCase()
      .normalize("NFD")
      // Unicode treats đ as its own letter, so removing accents does not change it.
      .replaceAll("đ", "d")
      .replace(/\p{Mn}/gu, "")
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, maxLength)
      .replace(/^-+|-+$/g, "")
  );
}
