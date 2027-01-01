import { PixelArrow } from "@/components/ui/pixel-arrow";
import { AccentBadge } from "@/components/link-page/link-button";
import { PlatformIcon } from "@/components/link-page/platform-icon";
import { Link } from "@/i18n/navigation";
import { resolveAssetUrl } from "@/lib/domain";
import { EXTERNAL_REL, isOnline, itemName } from "@/lib/link-page";
import { serverPath } from "@/lib/server-url";
import { cn } from "@/lib/utils";
import { resolveVideoThumbnail } from "@/lib/youtube";
import type { LinkBlock, LinkItem } from "@/types/link-page";
import { Server } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";

interface CompactContent {
  title: string;
  detail: string | null;
  picture: { src: string; unoptimized?: boolean } | null;
  fallback: React.ReactNode;
  live?: boolean;
}

function useCompactContent(block: LinkBlock): CompactContent {
  const t = useTranslations("Links");
  const item: LinkItem | undefined = block.items[0];
  const joined = (...parts: (string | null)[]) => parts.filter(Boolean).join(" · ") || null;
  const platformFill = item && (
    <PlatformIcon item={item} className="size-full rounded-none [&>svg]:size-9" />
  );

  if (block.type === "server" && block.server) {
    const { server } = block;
    const online = isOnline(server) && server.lastPlayerCount !== null;
    return {
      title: block.title ?? server.name,
      detail: online ? t("playersShort", { count: server.lastPlayerCount! }) : t("offline"),
      picture: null,
      fallback: server.imageUrl ? (
        <Image src={resolveAssetUrl(`${server.imageUrl}.webp`)} alt="" width={48} height={48} className="size-12 rounded-lg" />
      ) : (
        <Server className="size-9 text-ink-muted" aria-hidden="true" />
      ),
    };
  }

  const video = block.youtube?.videos[0];
  if (block.type === "youtube" && video) {
    return {
      title: video.title,
      detail: joined(block.title, t("latestVideo")),
      picture: { src: resolveVideoThumbnail(video.id) },
      fallback: platformFill,
    };
  }

  if (block.type === "twitch" && block.twitch) {
    const { stream, lastVideo, name } = block.twitch;
    if (stream) {
      return {
        title: stream.title,
        detail: joined(block.title, t("twitch.viewers", { count: stream.viewers })),
        picture: { src: stream.thumbnailUrl, unoptimized: true },
        fallback: platformFill,
        live: true,
      };
    }
    return {
      title: lastVideo?.title ?? block.title ?? name,
      detail: lastVideo ? joined(t("offline"), t("twitch.lastStream")) : t("twitch.channel"),
      picture: lastVideo?.thumbnailUrl ? { src: lastVideo.thumbnailUrl, unoptimized: true } : null,
      fallback: platformFill,
    };
  }

  return {
    title: block.title ?? (item ? itemName(item) : ""),
    detail: block.description,
    picture: block.imageUrl ? { src: resolveAssetUrl(block.imageUrl) } : null,
    fallback: platformFill,
  };
}

export function CompactBlock({ block, layout }: Readonly<{ block: LinkBlock; layout: "row" | "tile" }>) {
  const t = useTranslations("Links");
  const { title, detail, picture, fallback, live } = useCompactContent(block);
  const item: LinkItem | undefined = block.items[0];
  const tile = layout === "tile";

  const className = cn(
    "group flex min-w-0 rounded-lg border bg-tile",
    tile ? "flex-col gap-1.5 p-1.5" : "items-center gap-3 p-2",
    live || block.highlighted ? "border-accent" : "border-line",
  );

  const content = (
    <>
      <span
        className={cn(
          "relative flex aspect-video shrink-0 items-center justify-center overflow-hidden rounded-md bg-panel",
          tile ? "w-full" : "w-[124px]",
        )}
      >
        {picture ? (
          <Image
            src={picture.src}
            alt=""
            fill
            unoptimized={picture.unoptimized}
            sizes="(max-width: 480px) 50vw, 220px"
            className="object-cover"
          />
        ) : (
          fallback
        )}
        <span className="absolute left-1.5 top-1.5 flex flex-wrap gap-1 text-[11px] font-bold">
          {live && <span className="rounded bg-[#eb0400] px-1.5 py-0.5 uppercase text-white">{t("twitch.live")}</span>}
          {block.badge && <AccentBadge text={block.badge} className="text-[11px]" />}
        </span>
      </span>
      <span className={cn("flex min-w-0 flex-1 gap-2", tile && "px-0.5 pb-0.5")}>
        {tile && picture && item && <PlatformIcon item={item} className="size-6 rounded-md" />}
        <span className="flex min-w-0 flex-col gap-0.5">
          <span
            className={cn("line-clamp-2 font-semibold leading-snug group-hover:underline", tile ? "text-[13px]" : "text-sm")}
          >
            {title}
          </span>
          {detail && <span className="line-clamp-1 text-[11px] text-ink-muted">{detail}</span>}
        </span>
      </span>
      {!tile && <PixelArrow name="chevron-right" className="text-ink-muted" />}
    </>
  );

  if (block.server) {
    return (
      <Link href={serverPath(block.server.id, block.server.name)} target="_blank" className={className}>
        {content}
      </Link>
    );
  }

  const video = block.youtube?.videos[0];
  const lastStream = block.twitch?.stream ? null : block.twitch?.lastVideo;
  return (
    <a href={video?.url ?? lastStream?.url ?? item?.url} target="_blank" rel={EXTERNAL_REL} data-item={item?.id} className={className}>
      {content}
    </a>
  );
}
