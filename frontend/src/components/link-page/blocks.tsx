import { CompactBlock } from "@/components/link-page/compact-block";
import { ButtonTag, LinkButton } from "@/components/link-page/link-button";
import { PlatformGlyph } from "@/components/link-page/platform-icon";
import { TwitchBlock } from "@/components/link-page/twitch-block";
import { YoutubeBlock } from "@/components/link-page/youtube-block";
import { BlockButton } from "@/components/ui/block-button";
import { resolveAssetUrl } from "@/lib/domain";
import { accentColors, blockColors, EXTERNAL_REL, itemName } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkBlock, LinkItem, LinkServer } from "@/types/link-page";
import Image from "next/image";

const frame = (block: LinkBlock) => cn("rounded-lg border bg-tile", block.highlighted ? "border-accent" : "border-line");

function SectionBlock({ block }: Readonly<{ block: LinkBlock }>) {
  return <h2 className="mt-3 text-sm font-bold break-words text-ink-muted">{block.title}</h2>;
}

function SingleLinkBlock({ block, item }: Readonly<{ block: LinkBlock; item: LinkItem }>) {
  return (
    <LinkButton
      item={item}
      title={block.title ?? itemName(item)}
      detail={block.description}
      imageUrl={block.imageUrl}
      highlighted={block.highlighted}
    >
      {block.badge && <ButtonTag text={block.badge} />}
    </LinkButton>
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
        <h3 className="flex flex-wrap items-center gap-2 font-bold break-words">
          {block.title}
          {block.badge && <span className="rounded bg-accent px-1.5 py-0.5 text-xs text-accent-foreground">{block.badge}</span>}
        </h3>
        {block.description && <p className="text-[13px] text-ink-muted">{block.description}</p>}
        {block.items.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
            {block.items.map((item, index) => (
              <BlockButton key={item.id} asChild size="sm" variant="stone" style={index === 0 ? accentColors() : undefined}>
                <a href={item.url} rel={EXTERNAL_REL} data-item={item.id}>
                  {itemName(item)}
                </a>
              </BlockButton>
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
        <BlockButton
          key={item.id}
          asChild
          iconOnly
          variant="stone"
          style={item.platform?.color ? blockColors(item.platform.color) : undefined}
        >
          <a href={item.url} rel={EXTERNAL_REL} data-item={item.id} aria-label={itemName(item)}>
            <PlatformGlyph item={item} className="size-5" />
          </a>
        </BlockButton>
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

function Block(props: Readonly<{ block: LinkBlock; serverBlock: ServerRenderer }>) {
  return (
    <div data-block={props.block.id}>
      <BlockContent {...props} />
    </div>
  );
}

// Consecutive compact blocks share a two-column grid; one left without a neighbour takes the full width.
function CompactGroup({ blocks }: Readonly<{ blocks: LinkBlock[] }>) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {blocks.map((block, index) => {
        const alone = index === blocks.length - 1 && blocks.length % 2 === 1;
        return (
          <div key={block.id} data-block={block.id} className={cn("grid min-w-0", alone && "col-span-2")}>
            <CompactBlock block={block} layout={alone ? "row" : "tile"} />
          </div>
        );
      })}
    </div>
  );
}

function groupCompact(blocks: LinkBlock[]) {
  const groups: LinkBlock[][] = [];
  for (const block of blocks) {
    const previous = groups.at(-1);
    if (block.compact && previous?.[0].compact) previous.push(block);
    else groups.push([block]);
  }
  return groups;
}

export function Blocks({ blocks, serverBlock }: Readonly<{ blocks: LinkBlock[]; serverBlock: ServerRenderer }>) {
  const shown = blocks.filter((block) => block.type !== "server" || block.server);
  return groupCompact(shown).map((group) =>
    group[0].compact ? (
      <CompactGroup key={group[0].id} blocks={group} />
    ) : (
      <Block key={group[0].id} block={group[0]} serverBlock={serverBlock} />
    ),
  );
}
