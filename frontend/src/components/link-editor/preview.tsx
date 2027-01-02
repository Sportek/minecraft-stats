"use client";

import { Blocks } from "@/components/link-page/blocks";
import { PageHeader } from "@/components/link-page/page-header";
import { ServerCard } from "@/components/link-page/server-card";
import { getDayOfPlayerCounts } from "@/http/link-page";
import { accentStyle } from "@/lib/link-page";
import { toPreviewBlock, type DraftBlock } from "@/lib/link-editor";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkPlatformType, LinkServer, OwnedLinkPage } from "@/types/link-page";
import useSWR from "swr";

export type Appearance = Pick<OwnedLinkPage, "avatarUrl" | "displayName" | "bio" | "locale" | "theme" | "accentColor">;

function PreviewServerBlock({ block, server }: Readonly<{ block: LinkBlock; server: LinkServer }>) {
  const { data = [] } = useSWR(["server-day", server.id], () => getDayOfPlayerCounts(server.id));
  return <ServerCard block={block} server={server} history={data} />;
}

const isShown = (block: LinkBlock) => !["link", "youtube", "twitch"].includes(block.type) || block.items.length > 0;

/** A link page drawn inside the account, with its own theme and colour, never clickable. */
export function FramedPage({ appearance, blocks }: Readonly<{ appearance: Appearance; blocks: LinkBlock[] }>) {
  return (
    <div
      inert
      className={cn(
        "theme-scope flex w-full flex-col gap-2.5 rounded-lg border border-line bg-canvas p-4 text-ink",
        appearance.theme === "auto" ? null : appearance.theme
      )}
      style={accentStyle(appearance.accentColor)}
    >
      <PageHeader page={appearance} />
      <Blocks blocks={blocks.filter(isShown)} serverBlock={PreviewServerBlock} />
    </div>
  );
}

export function Preview({
  appearance,
  blocks,
  platforms,
}: Readonly<{ appearance: Appearance; blocks: DraftBlock[]; platforms: LinkPlatformType[] }>) {
  const shown = blocks
    .filter((block) => block.visible)
    .map((block) => toPreviewBlock(block, platforms))
    // Unsaved blocks have no id yet, and the list keys on it.
    .map((block, index) => ({ ...block, id: block.id || -(index + 1) }));

  return <FramedPage appearance={appearance} blocks={shown} />;
}
