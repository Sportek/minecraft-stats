import { ButtonTag, LinkButton } from "@/components/link-page/link-button";
import { EXTERNAL_REL } from "@/lib/link-page";
import { resolveVideoThumbnail, currentDate } from "@/lib/youtube";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkItem, YoutubeChannel, YoutubeVideo } from "@/types/link-page";
import { useFormatter, useTranslations } from "next-intl";
import Image from "next/image";

function VideoMeta({ video }: Readonly<{ video: YoutubeVideo }>) {
  const t = useTranslations("Links");
  const format = useFormatter();
  const age = format.relativeTime(new Date(video.publishedAt), currentDate());

  return (
    <span className="text-xs text-ink-muted">
      {video.views === null ? age : `${t("views", { count: video.views })} · ${age}`}
    </span>
  );
}

function Thumbnail({ video, wide }: Readonly<{ video: YoutubeVideo; wide: boolean }>) {
  return (
    <span className="relative block aspect-video overflow-hidden rounded-md bg-panel">
      <Image src={resolveVideoThumbnail(video.id)} alt="" fill sizes={wide ? "(max-width: 480px) 100vw, 440px" : "(max-width: 480px) 50vw, 215px"} className="object-cover" />
    </span>
  );
}

export function YoutubeBlock({
  block,
  channel,
  item,
}: Readonly<{ block: LinkBlock; channel: YoutubeChannel; item: LinkItem }>) {
  const t = useTranslations("Links");
  const videos = block.latestOnly ? channel.videos.slice(0, 1) : channel.videos;

  return (
    <div className="flex flex-col gap-2.5">
      <LinkButton
        item={item}
        title={block.title ?? channel.name}
        detail={t(block.latestOnly ? "latestVideo" : "latestVideos")}
        highlighted={block.highlighted}
      >
        {block.badge && <ButtonTag text={block.badge} />}
      </LinkButton>
      <div className="grid grid-cols-2 gap-2.5">
        {videos.map((video, index) => {
          // An odd count leaves the latest video alone on the first row.
          const wide = index === 0 && videos.length % 2 === 1;
          return (
            <a
              key={video.id}
              href={video.url}
              target="_blank" rel={EXTERNAL_REL}
              data-item={item.id}
              className={cn("group flex min-w-0 flex-col gap-1", wide && "col-span-2")}
            >
              <Thumbnail video={video} wide={wide} />
              <span className="line-clamp-2 text-[13px] leading-snug font-bold group-hover:underline">{video.title}</span>
              <VideoMeta video={video} />
            </a>
          );
        })}
      </div>
    </div>
  );
}
