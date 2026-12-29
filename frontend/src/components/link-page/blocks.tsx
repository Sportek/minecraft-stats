import { PlatformIcon } from "@/components/link-page/platform-icon";
import { TwitchBlock } from "@/components/link-page/twitch-block";
import { YoutubeBlock } from "@/components/link-page/youtube-block";
import { buttonVariants } from "@/components/ui/button";
import { resolveAssetUrl } from "@/lib/domain";
import { itemName } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkItem, LinkServer } from "@/types/link-page";
import { ChevronRight } from "lucide-react";
import Image from "next/image";

const EXTERNAL_REL = "nofollow ugc noopener";

const frame = (block: LinkBlock) =>
  cn("rounded-xl border bg-card", block.highlighted ? "border-accent" : "border-border");

function Badge({ text }: Readonly<{ text: string }>) {
  return (
    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-accent-foreground">{text}</span>
  );
}

function SectionBlock({ block }: Readonly<{ block: LinkBlock }>) {
  return (
    <div className="mt-2.5 flex items-center gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{block.title}</h2>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function SingleLinkBlock({ block, item }: Readonly<{ block: LinkBlock; item: LinkItem }>) {
  return (
    <a
      href={item.url}
      rel={EXTERNAL_REL}
      data-item={item.id}
      className={cn(frame(block), "flex items-center gap-3.5 px-3.5 py-3 transition-colors hover:border-accent")}
    >
      {block.imageUrl ? (
        <Image
          src={resolveAssetUrl(block.imageUrl)}
          alt=""
          width={42}
          height={42}
          className="size-[42px] shrink-0 rounded-lg object-cover"
        />
      ) : (
        <PlatformIcon item={item} className="size-[42px]" />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
          {block.title ?? itemName(item)}
          {block.badge && <Badge text={block.badge} />}
        </span>
        {block.description && <span className="text-[13px] text-muted-foreground">{block.description}</span>}
      </span>
      <ChevronRight className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
    </a>
  );
}

function CardBlock({ block }: Readonly<{ block: LinkBlock }>) {
  return (
    <div className={cn(frame(block), "overflow-hidden")}>
      {block.imageUrl && (
        <div className="relative aspect-[2/1]">
          <Image
            src={resolveAssetUrl(block.imageUrl)}
            alt=""
            fill
            sizes="(max-width: 480px) 100vw, 440px"
            className="object-cover"
          />
        </div>
      )}
      <div className="flex flex-col gap-2 p-3.5">
        <h3 className="flex flex-wrap items-center gap-2 font-bold">
          {block.title}
          {block.badge && <Badge text={block.badge} />}
        </h3>
        {block.description && <p className="text-[13px] text-muted-foreground">{block.description}</p>}
        {block.items.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
            {block.items.map((item, index) => (
              <a
                key={item.id}
                href={item.url}
                rel={EXTERNAL_REL}
                data-item={item.id}
                className={buttonVariants({ variant: index === 0 ? "secondary" : "outline", size: "lg" })}
              >
                {itemName(item)}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function IconsBlock({ block }: Readonly<{ block: LinkBlock }>) {
  return (
    <div className="flex flex-wrap justify-center gap-2.5">
      {block.items.map((item) => (
        <a
          key={item.id}
          href={item.url}
          rel={EXTERNAL_REL}
          data-item={item.id}
          aria-label={itemName(item)}
        >
          <PlatformIcon item={item} className="size-11" />
        </a>
      ))}
    </div>
  );
}

type ServerRenderer = React.ComponentType<{ block: LinkBlock; server: LinkServer }>;

function BlockContent({
  block,
  serverBlock: ServerBlock,
}: Readonly<{ block: LinkBlock; serverBlock: ServerRenderer }>) {
  if (block.type === "section") return <SectionBlock block={block} />;
  if (block.type === "card") return <CardBlock block={block} />;
  if (block.type === "icons") return <IconsBlock block={block} />;
  if (block.type === "server") {
    return block.server && <ServerBlock block={block} server={block.server} />;
  }
  if (block.type === "youtube" && block.youtube?.videos.length) {
    return <YoutubeBlock block={block} channel={block.youtube} item={block.items[0]} />;
  }
  if (block.type === "twitch" && block.twitch) {
    return <TwitchBlock block={block} channel={block.twitch} item={block.items[0]} />;
  }
  return <SingleLinkBlock block={block} item={block.items[0]} />;
}

export function Block(props: Readonly<{ block: LinkBlock; serverBlock: ServerRenderer }>) {
  if (props.block.type === "server" && !props.block.server) return null;
  return (
    <div data-block={props.block.id}>
      <BlockContent {...props} />
    </div>
  );
}
