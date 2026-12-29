import type { BlockType } from "@/lib/link-editor";
import { LayoutList, Link2, Mail, Server, Image as ImageIcon, Ellipsis, SquarePlay, Radio } from "lucide-react";

export type BlockKind = BlockType | "contact";

export const BLOCK_KINDS: BlockKind[] = ["card", "server", "youtube", "twitch", "section", "icons", "link", "contact"];

const ICONS: Record<BlockKind, typeof Link2> = {
  card: ImageIcon,
  server: Server,
  youtube: SquarePlay,
  twitch: Radio,
  section: LayoutList,
  icons: Ellipsis,
  link: Link2,
  contact: Mail,
};

export function KindIcon({ kind }: Readonly<{ kind: BlockKind }>) {
  const Glyph = ICONS[kind];
  return (
    <span className="flex size-[34px] shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
      <Glyph className="size-[18px]" aria-hidden="true" />
    </span>
  );
}
