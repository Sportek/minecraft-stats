import type { BlockType } from "@/lib/link-editor";
import Image from "next/image";

export type BlockKind = BlockType | "contact";

export const BLOCK_KINDS: BlockKind[] = ["card", "server", "youtube", "twitch", "section", "icons", "link", "contact"];

const ICONS: Record<BlockKind, string> = {
  card: "new",
  server: "tracked-servers",
  youtube: "view",
  twitch: "view",
  section: "edit",
  icons: "others",
  link: "links",
  contact: "email",
};

export function KindIcon({ kind }: Readonly<{ kind: BlockKind }>) {
  return <Image src={`/images/icons/${ICONS[kind]}.webp`} alt="" width={34} height={34} className="size-[34px] shrink-0" />;
}
