export type ChatMessagePart =
  | { kind: "text"; value: string }
  | { kind: "link"; href: string; label: string };

const SAFE_PRECEDING_CHAR = /^[\s(["':,\-–—;]$/;
const INTERNAL_PATH_CANDIDATE = /\/(?:vi|en)\/[^\s<>()"'[\]{}]+/g;
const TRAILING_PUNCTUATION = /[.,!?;:]+$/;

function isSafeInternalPath(candidate: string): boolean {
  if (!candidate.startsWith("/vi/") && !candidate.startsWith("/en/")) {
    return false;
  }
  // Must have at least one path character after /vi/ or /en/.
  if (candidate.length <= 4) {
    return false;
  }
  if (candidate.includes("//") || candidate.includes("..")) {
    return false;
  }
  return true;
}

function appendText(parts: ChatMessagePart[], value: string): void {
  if (!value) return;
  const last = parts[parts.length - 1];
  if (last && last.kind === "text") {
    last.value += value;
  } else {
    parts.push({ kind: "text", value });
  }
}

/**
 * Splits an assistant reply into plain text and safe same-site links starting
 * with `/vi/` or `/en/`. External URLs and arbitrary HTML are left as plain text.
 */
export function parseChatMessageParts(text: string): ChatMessagePart[] {
  if (!text) return [];

  const parts: ChatMessagePart[] = [];
  let cursor = 0;

  INTERNAL_PATH_CANDIDATE.lastIndex = 0;
  let match: RegExpExecArray | null = INTERNAL_PATH_CANDIDATE.exec(text);

  while (match !== null) {
    const start = match.index;
    const rawMatch = match[0];
    const preceding = start > 0 ? text[start - 1] : "";
    const validBoundary = start === 0 || SAFE_PRECEDING_CHAR.test(preceding);

    if (validBoundary) {
      const cleaned = rawMatch.replace(TRAILING_PUNCTUATION, "");
      if (isSafeInternalPath(cleaned)) {
        if (start > cursor) {
          appendText(parts, text.slice(cursor, start));
        }
        parts.push({ kind: "link", href: cleaned, label: cleaned });
        cursor = start + cleaned.length;
      }
    }

    match = INTERNAL_PATH_CANDIDATE.exec(text);
  }

  if (cursor < text.length) {
    appendText(parts, text.slice(cursor));
  }

  return parts;
}
