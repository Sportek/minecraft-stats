import { LetterTile } from "@/components/ui/letter-tile";
import { resolveAssetUrl } from "@/lib/domain";
import { cn } from "@/lib/utils";
import Image from "next/image";

const SIZES = { 36: "size-9 text-base", 56: "size-14 text-2xl" } as const;

interface CreatorAvatarProps {
  name: string;
  url: string | null;
  size: keyof typeof SIZES;
}

/** A creator's picture, or their initial. */
export function CreatorAvatar({ name, url, size }: Readonly<CreatorAvatarProps>) {
  if (url) {
    return (
      <Image
        src={resolveAssetUrl(url)}
        alt=""
        width={size}
        height={size}
        className={cn(SIZES[size], "shrink-0 rounded-lg object-cover")}
      />
    );
  }
  return <LetterTile name={name} className={cn(SIZES[size], "rounded-lg")} />;
}
