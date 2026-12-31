import type { TocEntry } from "@/components/content/table-of-contents";

const WORDS_PER_MINUTE = 200;
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

// French puts a space before these marks, which must not start a line. Display only.
export const keepPunctuation = (text: string) => text.replace(/ (?=[:;?!](?:\s|<|$))/g, "\u00a0");

export function readingMinutes(content: string) {
  const words = content.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

// Headings written as raw HTML by the old editor get no id from Markdown, hence the pass on the output.
// Those articles may also hold a second `<h1>`, or `<h3>` headings only.
export function withHeadingIds(html: string) {
  const body = html.replace(/<(\/?)h1\b/g, "<$1h2");
  const tag = /<h2\b/.test(body) ? "h2" : "h3";
  const entries: TocEntry[] = [];
  const marked = body.replace(new RegExp(`<${tag}([^>]*)>([\\s\\S]*?)</${tag}>`, "g"), (heading, attributes: string, inner: string) => {
    const title = inner
      .replace(/<[^>]*>|%[A-Z_]+_\d+%/g, "")
      .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity])
      .trim();
    if (!title) return heading;
    const id = `section-${entries.length + 1}`;
    entries.push({ id, title: keepPunctuation(title) });
    return `<${tag} id="${id}"${attributes.replace(/\sid="[^"]*"/, "")}>${keepPunctuation(inner)}</${tag}>`;
  });
  return { html: marked, entries };
}
