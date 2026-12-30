"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

// A heading counts as being read once it has scrolled this close to the top.
const READING_LINE_PX = 200;

export interface TocEntry {
  id: string;
  title: string;
}

export const TableOfContents = ({ entries, label }: { entries: TocEntry[]; label: string }) => {
  const [currentId, setCurrentId] = useState(entries[0].id);

  useEffect(() => {
    const headings = entries.map(({ id }) => document.getElementById(id)).filter((heading) => heading !== null);
    const update = () => {
      // The last sections are too short to ever reach the reading line.
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      const read = headings.filter((heading) => heading.getBoundingClientRect().top < READING_LINE_PX);
      const current = atBottom ? headings.at(-1) : (read.at(-1) ?? headings[0]);
      setCurrentId(current?.id ?? entries[0].id);
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => window.removeEventListener("scroll", update);
  }, [entries]);

  return (
    <nav aria-label={label} className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto">
      <ul className="grid gap-0.5">
        {entries.map(({ id, title }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={id === currentId ? "true" : undefined}
              className={cn(
                "block rounded-[5px] px-2.5 py-2 text-[15px] leading-snug font-medium text-ink-muted hover:bg-panel hover:text-ink",
                "focus-visible:ring-2 focus-visible:ring-ring",
                "aria-[current]:bg-sky aria-[current]:font-bold aria-[current]:text-ink"
              )}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};
