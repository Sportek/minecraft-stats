import { resolveVideoThumbnail, currentDate } from "@/lib/youtube";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkItem, YoutubeChannel, YoutubeVideo } from "@/types/link-page";
import { ChevronRight, Play } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { siYoutube } from "simple-icons";

const EXTERNAL_REL = "nofollow ugc noopener";

function VideoMeta({ video }: Readonly<{ video: YoutubeVideo }>) {
  const t = useTranslations("Links");
  const format = useFormatter();
  const age = format.relativeTime(new Date(video.publishedAt), currentDate());

  return (
    <span className="text-xs text-muted-foreground">
      {video.views === null ? age : `${t("views", { count: video.views })} · ${age}`}
    </span>
  );
}

function Thumbnail({ video, sizes, className }: Readonly<{ video: YoutubeVideo; sizes: string; className: string }>) {
  return (
    <span className={cn("relative block aspect-video shrink-0 overflow-hidden rounded-lg bg-secondary", className)}>
      <Image src={resolveVideoThumbnail(video.id)} alt="" fill sizes={sizes} className="object-cover" />
    </span>
  );
}

export function YoutubeBlock({
  block,
  channel,
  item,
}: Readonly<{ block: LinkBlock; channel: YoutubeChannel; item: LinkItem }>) {
  const t = useTranslations("Links");
  const [latest, ...older] = channel.videos;
  const others = block.latestOnly ? [] : older;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-card p-2.5",
        block.highlighted ? "border-accent" : "border-border",
      )}
    >
      <a href={item.url} rel={EXTERNAL_REL} data-item={item.id} className="group flex items-center gap-2.5 px-1 pt-0.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#ff0033] text-white">
          <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
            <path d={siYoutube.path} />
          </svg>
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-2 text-[15px] font-bold">
            <span className="truncate group-hover:underline">{block.title ?? channel.name}</span>
            {block.badge && (
              <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
                {block.badge}
              </span>
            )}
          </span>
          <span className="text-xs text-muted-foreground">{t(block.latestOnly ? "latestVideo" : "latestVideos")}</span>
        </span>
        <ChevronRight className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
      </a>

      <a href={latest.url} rel={EXTERNAL_REL} data-item={item.id} className="group flex flex-col gap-1.5">
        <span className="relative block">
          <Thumbnail video={latest} sizes="(max-width: 480px) 100vw, 440px" className="w-full" />
          <span className="absolute inset-0 m-auto flex size-12 items-center justify-center rounded-full bg-black/60 text-white transition-colors group-hover:bg-[#ff0033]">
            <Play className="size-5 fill-current" aria-hidden="true" />
          </span>
        </span>
        <span className="flex flex-col px-1">
          <span className="line-clamp-2 text-sm font-semibold group-hover:underline">{latest.title}</span>
          <VideoMeta video={latest} />
        </span>
      </a>

      {others.map((video) => (
        <a key={video.id} href={video.url} rel={EXTERNAL_REL} data-item={item.id} className="group flex gap-2.5">
          <Thumbnail video={video} sizes="128px" className="w-28" />
          <span className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
            <span className="line-clamp-2 text-[13px] font-semibold leading-snug group-hover:underline">
              {video.title}
            </span>
            <VideoMeta video={video} />
          </span>
        </a>
      ))}
    </div>
  );
}
