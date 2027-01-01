import { PlatformGlyph } from "@/components/link-page/platform-icon";
import { BlockButton } from "@/components/ui/block-button";
import { resolveAssetUrl } from "@/lib/domain";
import { accentColors, blockColors, EXTERNAL_REL } from "@/lib/link-page";
import { cn } from "@/lib/utils";
import type { LinkItem } from "@/types/link-page";
import Image from "next/image";

interface LinkButtonProps {
  item: LinkItem;
  title: string;
  detail?: string | null;
  imageUrl?: string | null;
  highlighted?: boolean;
  children?: React.ReactNode;
}

/** A link as a key in its platform's colour; a highlighted one takes the creator's colour. */
export function LinkButton({ item, title, detail, imageUrl, highlighted, children }: Readonly<LinkButtonProps>) {
  const color = item.platform?.color;
  let style: React.CSSProperties | undefined;
  if (highlighted) style = accentColors();
  else if (color) style = blockColors(color);

  return (
    <BlockButton asChild variant="stone" style={style} className="flow-root w-full [&_.block-btn-face]:justify-start [&_.block-btn-face]:py-2.5 [&_.block-btn-face]:px-4 [&_.block-btn-face]:text-left">
      <a href={item.url} target="_blank" rel={EXTERNAL_REL} data-item={item.id}>
        {imageUrl ? (
          <Image src={resolveAssetUrl(imageUrl)} alt="" width={36} height={36} className="my-1 size-9 shrink-0 rounded object-cover" />
        ) : (
          <PlatformGlyph item={item} className="size-5 shrink-0" />
        )}
        <span className="flex min-w-0 flex-1 flex-col gap-1 break-words">
          {title}
          {detail && <span className="text-[13px] font-medium">{detail}</span>}
        </span>
        {children}
      </a>
    </BlockButton>
  );
}

export function AccentBadge({ text, className }: Readonly<{ text: string; className?: string }>) {
  return (
    <span className={cn("rounded bg-accent px-1.5 py-0.5 text-xs font-bold text-accent-foreground", className)}>{text}</span>
  );
}

export function ButtonTag({ text, live }: Readonly<{ text: string; live?: boolean }>) {
  return (
    <span className={`shrink-0 rounded bg-white px-1.5 py-0.5 text-xs font-bold ${live ? "text-[#b00300]" : "text-[#10141c]"}`}>
      {text}
    </span>
  );
}
