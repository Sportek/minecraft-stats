import { ButtonTag, LinkButton } from "@/components/link-page/link-button";
import { EXTERNAL_REL } from "@/lib/link-page";
import { currentDate } from "@/lib/youtube";
import type { LinkBlock, LinkItem, TwitchChannel } from "@/types/link-page";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";

function Thumbnail({ src, children }: Readonly<{ src: string; children?: React.ReactNode }>) {
  return (
    <span className="relative block aspect-video overflow-hidden rounded-md bg-panel">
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
    <div className="flex flex-col gap-2.5">
      <LinkButton
        item={item}
        title={block.title ?? channel.name}
        detail={stream ? `${t("viewers", { count: stream.viewers })} · ${stream.game}` : null}
        highlighted={block.highlighted}
      >
        {block.badge && <ButtonTag text={block.badge} />}
        {stream && <ButtonTag text={t("live")} live />}
      </LinkButton>

      {stream && (
        <a href={item.url} target="_blank" rel={EXTERNAL_REL} data-item={item.id} className="group flex flex-col gap-1">
          <Thumbnail src={stream.thumbnailUrl} />
          <span className="line-clamp-2 text-[13px] font-bold group-hover:underline">{stream.title}</span>
        </a>
      )}

      {!stream && lastVideo && (
        <a href={lastVideo.url} target="_blank" rel={EXTERNAL_REL} data-item={item.id} className="group flex flex-col gap-1">
          {lastVideo.thumbnailUrl && (
            <Thumbnail src={lastVideo.thumbnailUrl}>
              <span className="absolute right-2 bottom-2 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
                {lastVideo.duration}
              </span>
            </Thumbnail>
          )}
          <span className="line-clamp-2 text-[13px] font-bold group-hover:underline">{lastVideo.title}</span>
          <span className="text-xs text-ink-muted">
            {t("lastStream")} · {format.relativeTime(new Date(lastVideo.publishedAt), currentDate())}
          </span>
        </a>
      )}
    </div>
  );
}
