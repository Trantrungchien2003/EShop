export type ArticleBlock =
  | { type: "h2" | "h3" | "p"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "image"; alt: string; url: string }
  | { type: "products"; skus: string[] };

export function parseArticleBody(body: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  let previous: ArticleBlock | undefined;
  for (const raw of body.split(/\r\n?|\n/)) {
    const line = raw.trimEnd();
    if (!line) {
      previous = undefined;
      continue;
    }
    const sku = /^\[\[product:([^\]]{1,50})\]\]$/.exec(line)?.[1];
    const image = /^!\[([^\]]*)\]\((.*)\)$/.exec(line);
    const list = /^(-|\d+\.) (.+)$/.exec(line);
    if (sku) {
      if (previous?.type === "products") {
        previous.skus.push(sku);
        continue;
      }
      previous = { type: "products", skus: [sku] };
    } else if (image)
      previous = { type: "image", alt: image[1], url: image[2] };
    else if (line.startsWith("### "))
      previous = { type: "h3", text: line.slice(4) };
    else if (line.startsWith("## "))
      previous = { type: "h2", text: line.slice(3) };
    else if (list) {
      const type = list[1] === "-" ? "ul" : "ol";
      if (previous?.type === type) {
        previous.items.push(list[2]);
        continue;
      }
      previous = { type, items: [list[2]] };
    } else {
      if (previous?.type === "p") {
        previous.text += "\n" + line;
        continue;
      }
      previous = { type: "p", text: line };
    }
    blocks.push(previous);
  }
  return blocks;
}

export function isAllowedLink(target: string) {
  if (/[\\\s\p{Cc}]/u.test(target)) return false;
  if (target.startsWith("/")) return !target.startsWith("//");
  return /^https:\/\/[^/?#]/i.test(target) && URL.canParse(target);
}

export type ArticleInline = { text: string; bold?: boolean; href?: string };
export function parseInline(line: string): ArticleInline[] {
  const parts: ArticleInline[] = [];
  let start = 0;
  for (const match of line.matchAll(
    /\*\*([^*\r\n]+)\*\*|\[([^[\]\r\n]+)\]\(([^()\r\n]*(?:\([^()\r\n]*\)[^()\r\n]*)*)\)/g,
  )) {
    if (match.index > start)
      parts.push({ text: line.slice(start, match.index) });
    if (match[1]) parts.push({ text: match[1], bold: true });
    else
      parts.push(
        isAllowedLink(match[3])
          ? { text: match[2], href: match[3] }
          : { text: match[2] },
      );
    start = match.index + match[0].length;
  }
  if (start < line.length) parts.push({ text: line.slice(start) });
  return parts;
}
