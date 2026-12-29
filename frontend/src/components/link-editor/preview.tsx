"use client";

import { Blocks } from "@/components/link-page/blocks";
import { PageHeader } from "@/components/link-page/page-header";
import { ServerCard } from "@/components/link-page/server-card";
import { getDayOfPlayerCounts } from "@/http/link-page";
import { toPreviewBlock, type DraftBlock } from "@/lib/link-editor";
import { accentStyle } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkPlatformType, LinkServer, OwnedLinkPage } from "@/types/link-page";
import { useTranslations } from "next-intl";
import useSWR from "swr";

export type Appearance = Pick<
  OwnedLinkPage,
  "avatarUrl" | "displayName" | "bio" | "locale" | "theme" | "accentColor"
>;

function PreviewServerBlock({ block, server }: Readonly<{ block: LinkBlock; server: LinkServer }>) {
  const { data = [] } = useSWR(["server-day", server.id], () => getDayOfPlayerCounts(server.id));
  return <ServerCard block={block} server={server} history={data} />;
}

const isShown = (block: LinkBlock) =>
  (!["link", "youtube", "twitch"].includes(block.type) || block.items.length > 0);

export function Preview({
  appearance,
  blocks,
  platforms,
}: Readonly<{ appearance: Appearance; blocks: DraftBlock[]; platforms: LinkPlatformType[] }>) {
  const t = useTranslations("LinkEditor");
  const shown = blocks
    .filter((block) => block.visible)
    .map((block) => toPreviewBlock(block, platforms))
    // Unsaved blocks have no id yet, and the list keys on it.
    .map((block, index) => ({ ...block, id: block.id || -(index + 1) }))
    .filter(isShown);

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="text-xs text-muted-foreground">{t("preview")}</span>
      <div
        inert
        className={cn(
          "theme-scope flex h-[750px] w-[390px] max-w-full flex-col gap-2.5 overflow-hidden rounded-[34px] border-[7px] border-border bg-canvas p-4 text-foreground [zoom:0.85]",
          appearance.theme === "auto" ? null : appearance.theme,
        )}
        style={accentStyle(appearance.accentColor)}
      >
        <PageHeader page={appearance} />
        <Blocks blocks={shown} serverBlock={PreviewServerBlock} />
      </div>
    </div>
  );
}
