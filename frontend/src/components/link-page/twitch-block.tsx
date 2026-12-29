import { currentDate } from "@/lib/youtube";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkItem, TwitchChannel } from "@/types/link-page";
import { ChevronRight } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";
import { siTwitch } from "simple-icons";

const EXTERNAL_REL = "nofollow ugc noopener";

function Thumbnail({ src, children }: Readonly<{ src: string; children?: React.ReactNode }>) {
  return (
    <span className="relative block aspect-video overflow-hidden rounded-lg bg-secondary">
      {/* Unoptimized: the live preview keeps the same address while its picture changes. */}
      <Image src={src} alt="" fill unoptimized className="object-cover" />
      {children}
    </span>
  );
}

export function TwitchBlock({
  block,
  channel,
  item,
}: Readonly<{ block: LinkBlock; channel: TwitchChannel; item: LinkItem }>) {
  const t = useTranslations("Links.twitch");
  const format = useFormatter();
  const { stream, lastVideo } = channel;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-card p-2.5",
        stream || block.highlighted ? "border-accent" : "border-border",
      )}
    >
      <a href={item.url} rel={EXTERNAL_REL} data-item={item.id} className="group flex items-center gap-2.5 px-1 pt-0.5">
        {channel.avatarUrl ? (
          <Image src={channel.avatarUrl} alt="" width={32} height={32} unoptimized className="size-8 shrink-0 rounded-full" />
        ) : (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#9146ff] text-white">
            <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden="true">
              <path d={siTwitch.path} />
            </svg>
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-2 text-[15px] font-bold">
            <span className="truncate group-hover:underline">{block.title ?? channel.name}</span>
            {stream && (
              <span className="shrink-0 rounded-full bg-[#eb0400] px-2 py-0.5 text-xs uppercase text-white">
                {t("live")}
              </span>
            )}
            {block.badge && (
              <span className="shrink-0 rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">
                {block.badge}
              </span>
            )}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {stream ? `${t("viewers", { count: stream.viewers })} · ${stream.game}` : t("channel")}
          </span>
        </span>
        <ChevronRight className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
      </a>

      {stream && (
        <a href={item.url} rel={EXTERNAL_REL} data-item={item.id} className="group flex flex-col gap-1.5">
          <Thumbnail src={stream.thumbnailUrl} />
          <span className="line-clamp-2 px-1 text-sm font-semibold group-hover:underline">{stream.title}</span>
        </a>
      )}

      {!stream && lastVideo && (
        <a href={lastVideo.url} rel={EXTERNAL_REL} data-item={item.id} className="group flex flex-col gap-1.5">
          {lastVideo.thumbnailUrl && (
            <Thumbnail src={lastVideo.thumbnailUrl}>
              <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
                {lastVideo.duration}
              </span>
            </Thumbnail>
          )}
          <span className="flex flex-col px-1">
            <span className="line-clamp-2 text-sm font-semibold group-hover:underline">{lastVideo.title}</span>
            <span className="text-xs text-muted-foreground">
              {t("lastStream")} · {format.relativeTime(new Date(lastVideo.publishedAt), currentDate())}
            </span>
          </span>
        </a>
      )}
    </div>
  );
}
