"use client";

import type { LinkBlock, LinkStats } from "@/types/link-page";
import { useTranslations } from "next-intl";

// These draw one target for the whole block, whatever the visitor clicked inside it.
const WHOLE_BLOCK: LinkBlock["type"][] = ["server", "youtube", "twitch"];

const TAG =
  "position:absolute;top:-7px;right:-5px;z-index:5;padding:3px 6px;border-radius:3px;" +
  "background:var(--medal-gold);color:var(--medal-gold-ink);font:800 11px/1 var(--font-sans);white-space:nowrap";

/** Writes the clicks of each button onto the page drawn inside, without touching the public components. */
export function ClickTags({
  blocks,
  links,
  children,
}: Readonly<{ blocks: LinkBlock[]; links: LinkStats["links"]; children: React.ReactNode }>) {
  const t = useTranslations("LinkStats");
  const clicksOf = (blockId: number, itemId?: number) =>
    links
      .filter((link) => link.blockId === blockId && (itemId === undefined || link.itemId === itemId))
      .reduce((total, link) => total + link.clicks, 0);

  const tags = blocks.flatMap((block) => {
    const target = `.click-tags [data-block="${block.id}"]`;
    if (WHOLE_BLOCK.includes(block.type)) return [{ target, text: t("clickCount", { count: clicksOf(block.id) }) }];
    return block.items.map((item) => {
      const count = clicksOf(block.id, item.id);
      return {
        target: `${target} [data-item="${item.id}"]`,
        // An icon is too narrow for the word.
        text: block.type === "icons" ? String(count) : t("clickCount", { count }),
      };
    });
  });

  return (
    <div className="click-tags">
      <style>
        {tags
          .map(({ target, text }) => `${target}{position:relative}${target}::after{content:${JSON.stringify(text)};${TAG}}`)
          .join("")}
      </style>
      {children}
    </div>
  );
}
