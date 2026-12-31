import type { TocEntry } from "@/components/content/table-of-contents";

const WORDS_PER_MINUTE = 200;
const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };

export function readingMinutes(content: string) {
  const words = content.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}

// Headings written as raw HTML by the old editor get no id from Markdown, hence the pass on the output.
export function withHeadingIds(html: string) {
  const entries: TocEntry[] = [];
  const marked = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (_, attributes: string, inner: string) => {
    const title = inner
      .replace(/<[^>]*>|%[A-Z_]+_\d+%/g, "")
      .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity])
      .trim();
    const id = `section-${entries.length + 1}`;
    if (title) entries.push({ id, title });
    const rest = attributes.replace(/\sid="[^"]*"/, "");
    return title ? `<h2 id="${id}"${rest}>${inner}</h2>` : `<h2${attributes}>${inner}</h2>`;
  });
  return { html: marked, entries };
}
